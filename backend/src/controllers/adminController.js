
const prisma = require("../config/prisma");

async function getDashboard(req, res) {
  try {
    const [
      totalUsers,
      activeProviders,
      totalBookings,
      bookingGroups,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: { role: "PROVIDER", status: "ACTIVE" },
      }),
      prisma.booking.count(),
      prisma.booking.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
    ]);

    const bookingsByStatus = {};

    for (const group of bookingGroups) {
      bookingsByStatus[group.status] = group._count._all;
    }

    return res.json({
      metrics: {
        totalUsers,
        activeProviders,
        totalBookings,
        bookingsByStatus,
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return res.status(500).json({
      message: "Unable to load dashboard",
    });
  }
}

async function getProviders(req, res) {
  try {
    const providers = await prisma.user.findMany({
      where: { role: "PROVIDER" },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ providers });
  } catch (error) {
    console.error("Get providers error:", error);
    return res.status(500).json({
      message: "Unable to fetch providers",
    });
  }
}

async function updateProviderStatus(req, res) {
  try {
    const { status } = req.body;

    if (!["ACTIVE", "SUSPENDED"].includes(status)) {
      return res.status(400).json({
        message: "Status must be ACTIVE or SUSPENDED",
      });
    }

    const provider = await prisma.user.findFirst({
      where: {
        id: req.params.id,
        role: "PROVIDER",
      },
    });

    if (!provider) {
      return res.status(404).json({
        message: "Provider not found",
      });
    }

    const updatedProvider = await prisma.user.update({
      where: { id: provider.id },
      data: { status },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
      },
    });

    return res.json({
      message: `Provider ${status.toLowerCase()} successfully`,
      provider: updatedProvider,
    });
  } catch (error) {
    console.error("Update provider status error:", error);
    return res.status(500).json({
      message: "Unable to update provider",
    });
  }
}

async function getAllBookings(req, res) {
  try {
    const bookings = await prisma.booking.findMany({
      include: {
        customer: {
          select: { id: true, name: true, email: true },
        },
        provider: {
          select: { id: true, name: true, email: true },
        },
        service: {
          include: {
            category: true,
          },
        },
        review: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ bookings });
  } catch (error) {
    console.error("Get all bookings error:", error);
    return res.status(500).json({
      message: "Unable to fetch bookings",
    });
  }
}

async function reassignBooking(req, res) {
  try {
    const { providerId } = req.body;

    if (!providerId) {
      return res.status(400).json({
        message: "Provider ID is required",
      });
    }

    const provider = await prisma.user.findFirst({
      where: {
        id: providerId,
        role: "PROVIDER",
        status: "ACTIVE",
      },
    });

    if (!provider) {
      return res.status(404).json({
        message: "Active provider not found",
      });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(booking.status)) {
      return res.status(409).json({
        message: "Completed or cancelled bookings cannot be reassigned",
      });
    }

    const conflict = await prisma.booking.findFirst({
      where: {
        providerId,
        date: booking.date,
        slot: booking.slot,
        status: { in: ["ACCEPTED", "IN_PROGRESS"] },
        id: { not: booking.id },
      },
    });

    if (conflict) {
      return res.status(409).json({
        message: "Provider already has a booking in this slot",
      });
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        providerId,
        status: "ACCEPTED",
      },
    });

    return res.json({
      message: "Booking reassigned successfully",
      booking: updated,
    });
  } catch (error) {
    console.error("Reassign booking error:", error);
    return res.status(500).json({
      message: "Unable to reassign booking",
    });
  }
}

async function adminCancelBooking(req, res) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: req.params.id },
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found",
      });
    }

    if (["COMPLETED", "CANCELLED"].includes(booking.status)) {
      return res.status(409).json({
        message: "Booking cannot be cancelled",
      });
    }

    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { status: "CANCELLED" },
    });

    return res.json({
      message: "Booking cancelled by admin",
      booking: updated,
    });
  } catch (error) {
    console.error("Admin cancel booking error:", error);
    return res.status(500).json({
      message: "Unable to cancel booking",
    });
  }
}

module.exports = {
  getDashboard,
  getProviders,
  updateProviderStatus,
  getAllBookings,
  reassignBooking,
  adminCancelBooking,
};