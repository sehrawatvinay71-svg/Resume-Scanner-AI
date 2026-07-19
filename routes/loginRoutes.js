const express = require("express");
const User = require("../models/user");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config/env");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || typeof password !== "string") {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(401).json({
        message: "invalid email or password",
      });
    }
    const passwordIsHashed = user.password.startsWith("$2");
    const passwordMatches = passwordIsHashed
      ? await bcrypt.compare(password, user.password)
      : password === user.password;
    if (!passwordMatches) {
      return res.status(401).json({ message: "invalid email or password" });
    }
    if (!passwordIsHashed) {
      user.password = await bcrypt.hash(password, 12);
      await user.save();
    }
    const token = jwt.sign({ userId: user._id.toString() }, config.jwtSecret, {
      expiresIn: "1h",
    });
    res.status(200).json({
      message: "Login Successful",
      name: user.name,
      token,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
