
const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");

const {
  createBooking,
  getMyBookings,
  getProviderJobs,
  acceptBooking,
  updateBookingStatus,
  cancelBooking,
  createReview,
} = require("../controllers/bookingController");

const router = express.Router();

router.use(authenticate);

// Customer routes
router.post("/", authorize("CUSTOMER"), createBooking);
router.get("/mine", authorize("CUSTOMER"), getMyBookings);
router.post("/:id/cancel", authorize("CUSTOMER"), cancelBooking);
router.post("/:id/reviews", authorize("CUSTOMER"), createReview);

// Provider routes
router.get("/provider/jobs", authorize("PROVIDER"), getProviderJobs);
router.post("/:id/accept", authorize("PROVIDER"), acceptBooking);
router.post("/:id/:action", authorize("PROVIDER"), updateBookingStatus);

module.exports = router;
