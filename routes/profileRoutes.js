const express = require("express");
const User = require("../models/user");
const authenticate = require("../middleware/authenticate");

const router = express.Router();

router.get("/", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("name email");

    if (!user) {
      return res.status(404).json({
        message: "User account not found",
      });
    }

    return res.status(200).json({
      profile: {
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(`Load profile failed: ${error.message}`);

    return res.status(500).json({
      message: "Unable to load profile",
    });
  }
});

router.patch("/", authenticate, async (req, res) => {
  try {
    const { name, email } = req.body;
    const normalizedName = typeof name === "string" ? name.trim() : "";
    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      normalizedName.length < 2 ||
      normalizedName.length > 100 ||
      normalizedEmail.length > 254 ||
      !emailPattern.test(normalizedEmail)
    ) {
      return res.status(400).json({
        message: "Enter a valid name and email address",
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.userId },
    }).select("_id");

    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists",
      });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        message: "User account not found",
      });
    }

    user.name = normalizedName;
    user.email = normalizedEmail;

    await user.save();

    return res.status(200).json({
      message: "Profile updated successfully",
      profile: {
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error(`Update profile failed: ${error.message}`);

    return res.status(500).json({
      message: "Unable to update profile",
    });
  }
});

module.exports = router;
