const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const config = require("./config/env");
const registerRoutes = require("./routes/registerRoutes");
const loginRoutes = require("./routes/loginRoutes");
const analyzeRoutes = require("./routes/analyzeRoutes");
const changePasswordRoutes = require("./routes/changePasswordRoutes");
const scanRoutes = require("./routes/scanRoutes");
const profileRoutes = require("./routes/profileRoutes");

const app = express();

app.use(cors({ origin: config.clientOrigin }));
app.use(express.static("public"));
app.use(express.json());

app.use("/register", registerRoutes);
app.use("/login", loginRoutes);
app.use("/api/analyze", analyzeRoutes);
app.use("/api/change-password", changePasswordRoutes);
app.use("/api/scans", scanRoutes);
app.use("/api/profile", profileRoutes);

app.get("/", (req, res) => {
  res.send("Hello");
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

async function startServer() {
  if (!config.mongoUri) {
    throw new Error("MONGO_URI is required");
  }
  if (!config.jwtSecret) throw new Error("JWT_SECRET is required");

  await mongoose.connect(config.mongoUri);
  console.log("MongoDB connected successfully");

  return app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Server startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { app, startServer };
