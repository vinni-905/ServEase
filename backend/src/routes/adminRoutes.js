
const express = require("express");
const { authenticate, authorize } = require("../middleware/auth");

const {
  getDashboard,
  getProviders,
  updateProviderStatus,
  getAllBookings,
  reassignBooking,
  adminCancelBooking,
} = require("../controllers/adminController");

const router = express.Router();

router.use(authenticate);
router.use(authorize("ADMIN"));

router.get("/dashboard", getDashboard);
router.get("/providers", getProviders);
router.patch("/providers/:id/status", updateProviderStatus);

router.get("/bookings", getAllBookings);
router.patch("/bookings/:id/reassign", reassignBooking);
router.patch("/bookings/:id/cancel", adminCancelBooking);

module.exports = router;
