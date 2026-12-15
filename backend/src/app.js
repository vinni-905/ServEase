
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());
const authRoutes = require("./routes/authRoutes");

app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.json({
    message: "ServEase API is running!",
    status: "success",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    application: "ServEase",
  });
});

module.exports = app;
const serviceRoutes = require("./routes/serviceRoutes");

app.use("/api/services", serviceRoutes);
const bookingRoutes = require("./routes/bookingRoutes");

app.use("/api/bookings", bookingRoutes);
app.use("/api/admin", require("./routes/adminRoutes"));
