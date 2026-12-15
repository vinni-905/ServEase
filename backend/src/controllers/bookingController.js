
const { z } = require("zod");
const { Prisma } = require("@prisma/client");
const prisma = require("../config/prisma");

const bookingSchema = z.object({
  serviceId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/),
  address: z.string().trim().min(10).max(300),
});

async function createBooking(req, res) {
  const parsed = bookingSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      message: "Invalid booking details",
      errors: parsed.error.flatten().fieldErrors,
    });
  }

  const { serviceId, date, slot, address } = parsed.data;
  const startDate = new Date(`${date}T00:00:00.000Z`);

  if (
    Number.isNaN(startDate.getTime()) ||
    startDate.toISOString().slice(0, 10) !== date ||
    startDate < new Date(new Date().toISOString().slice(0, 10))
  ) {
    return res.status(400).json({ message: "Booking date must be today or later" });
  }

  const [start, end] = slot.split("-");

  if (start >= end) {
    return res.status(400).json({ message: "Invalid time slot range" });
  }

  try {
    const service = await prisma.service.findFirst({
      where: {
        id: serviceId,
        isActive: true,
        category: { isActive: true },
      },
    });

    if (!service) {
      return res.status(404).json({ message: "Active service not found" });
    }

    const booking = await prisma.booking.create({
      data: {
        customerId: req.user.id,
        serviceId,
        date: startDate,
        slot,
        address,
      },
      include: {
        service: { include: { category: true } },
      },
    });

    return res.status(201).json({
      message: "Booking created successfully",
      booking,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "You have already booked this service for this date and slot",
      });
    }

    console.error("Create booking error:", error);
    return res.status(500).json({ message: "Unable to create booking" });
  }
}

async function getMyBookings(req, res) {
  try {
    const bookings = await prisma.booking.findMany({
      where: { customerId: req.user.id },
      include: {
        service: true,
        provider: {
          select: { id: true, name: true },
        },
        review: true,
      },
      orderBy: { createdAt: "desc" },
    });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch bookings" });
  }
}

async function getProviderJobs(req, res) {
  try {
    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          { status: "PENDING", providerId: null },
          { providerId: req.user.id },
        ],
      },
      include: {
        service: true,
        customer: {
          select: { id: true, name: true },
        },
      },
      orderBy: [{ date: "asc" }, { createdAt: "desc" }],
    });

    res.json({ count: bookings.length, bookings });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch provider jobs" });
  }
}

async function acceptBooking(req, res) {
  try {
    const booking = await prisma.$transaction(
      async (tx) => {
        const existing = await tx.booking.findUnique({
          where: { id: req.params.id },
        });

        if (!existing) {
          throw new Error("BOOKING_NOT_FOUND");
        }

        if (existing.status !== "PENDING" || existing.providerId !== null) {
          throw new Error("BOOKING_UNAVAILABLE");
        }

        const conflict = await tx.booking.findFirst({
          where: {
            providerId: req.user.id,
            date: existing.date,
            slot: existing.slot,
            status: { in: ["ACCEPTED", "IN_PROGRESS"] },
          },
        });

        if (conflict) {
          throw new Error("PROVIDER_SLOT_CONFLICT");
        }

        const result = await tx.booking.updateMany({
          where: {
            id: existing.id,
            status: "PENDING",
            providerId: null,
          },
          data: {
            providerId: req.user.id,
            status: "ACCEPTED",
          },
        });

        if (result.count !== 1) {
          throw new Error("BOOKING_UNAVAILABLE");
        }

        return tx.booking.findUnique({
          where: { id: existing.id },
          include: { service: true },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );

    res.json({ message: "Booking accepted", booking });
  } catch (error) {
    if (error.message === "BOOKING_NOT_FOUND") {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (error.message === "BOOKING_UNAVAILABLE") {
      return res.status(409).json({ message: "Booking is no longer available" });
    }

    if (error.message === "PROVIDER_SLOT_CONFLICT") {
      return res.status(409).json({
        message: "You already have an active job in this time slot",
      });
    }

    if (error.code === "P2034") {
      return res.status(409).json({
        message: "Booking conflict. Please refresh and try again",
      });
    }

    console.error("Accept booking error:", error);
    res.status(500).json({ message: "Unable to accept booking" });
  }
}

async function updateBookingStatus(req, res) {
  const transitions = {
    start: { from: "ACCEPTED", to: "IN_PROGRESS" },
    complete: { from: "IN_PROGRESS", to: "COMPLETED" },
  };

  const transition = transitions[req.params.action];

  if (!transition) {
    return res.status(400).json({ message: "Invalid booking action" });
  }

  try {
    const result = await prisma.booking.updateMany({
      where: {
        id: req.params.id,
        providerId: req.user.id,
        status: transition.from,
      },
      data: { status: transition.to },
    });

    if (result.count !== 1) {
      const booking = await prisma.booking.findUnique({
        where: { id: req.params.id },
      });

      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }

      return res.status(409).json({
        message: "Invalid status transition or booking not assigned to you",
      });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
      include: { service: true },
    });

    res.json({ message: `Booking ${transition.to.toLowerCase()}`, booking });
  } catch (error) {
    console.error("Update booking error:", error);
    res.status(500).json({ message: "Unable to update booking" });
  }
}

async function cancelBooking(req, res) {
  try {
    const result = await prisma.booking.updateMany({
      where: {
        id: req.params.id,
        customerId: req.user.id,
        status: "PENDING",
      },
      data: { status: "CANCELLED" },
    });

    if (result.count !== 1) {
      return res.status(409).json({
        message: "Booking cannot be cancelled or does not belong to you",
      });
    }

    res.json({ message: "Booking cancelled successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to cancel booking" });
  }
}

async function createReview(req, res) {
  try {
    const rating = Number(req.body.rating);
    const comment = req.body.comment?.trim() || null;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating must be a whole number between 1 and 5",
      });
    }

    if (comment && comment.length > 500) {
      return res.status(400).json({
        message: "Comment cannot exceed 500 characters",
      });
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: req.params.id,
        customerId: req.user.id,
        status: "COMPLETED",
      },
    });

    if (!booking) {
      return res.status(404).json({
        message: "Completed booking not found or does not belong to you",
      });
    }

    const review = await prisma.review.create({
      data: {
        bookingId: booking.id,
        customerId: req.user.id,
        rating,
        comment,
      },
    });

    return res.status(201).json({
      message: "Review submitted successfully",
      review,
    });
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "This booking already has a review",
      });
    }

    console.error("Create review error:", error);
    return res.status(500).json({
      message: "Unable to submit review",
    });
  }
}


module.exports = {
  createBooking,
  getMyBookings,
  getProviderJobs,
  acceptBooking,
  updateBookingStatus,
  cancelBooking,
  createReview,
};
