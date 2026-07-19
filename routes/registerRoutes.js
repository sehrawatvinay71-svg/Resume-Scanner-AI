const express = require("express");
const User = require("../models/user");
const bcrypt = require("bcryptjs");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (
      !name?.trim() ||
      !email?.trim() ||
      typeof password !== "string" ||
      password.length < 8
    ) {
      return res.status(400).json({
        message:
          "Name, valid email and minimum 8-character password are required",
      });
    }
    const existingUser = await User.findOne({
      email: email.trim().toLowerCase(),
    });
    if (existingUser)
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    const passwordHash = await bcrypt.hash(password, 12);
    return res.status(400).json({
      message:
        "Name, valid email and minimum 8-character password are required",
    });

    const user = new User({
      name,
      email: email.trim().toLowerCase(),
      password: passwordHash,
    });
    await user.save();
    res.json({
      message: "user registered successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
