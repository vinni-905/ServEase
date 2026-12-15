
const express = require("express");
const {
  getServices,
  getAdminServices,
  getCategories,
  createCategory,
  createService,
  updateService,
} = require("../controllers/serviceController");

const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

// Public catalog
router.get("/", getServices);
router.get("/categories", getCategories);
router.get("/admin/all", authenticate, authorize("ADMIN"), getAdminServices);

// Admin-only management
router.post(
  "/categories",
  authenticate,
  authorize("ADMIN"),
  createCategory
);

router.post(
  "/",
  authenticate,
  authorize("ADMIN"),
  createService
);

router.patch(
  "/:id",
  authenticate,
  authorize("ADMIN"),
  updateService
);

module.exports = router;
