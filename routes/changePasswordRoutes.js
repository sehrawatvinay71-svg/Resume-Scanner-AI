const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/user");
const authenticate = require("../middleware/authenticate");

const router = express.Router();

router.patch("/", authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      newPassword.length < 8
    ) {
      return res
        .status(400)
        .json({
          message:
            "Current password and a minimum 8-character new password are required",
        });
    }
    if (currentPassword === newPassword) {
      return res
        .status(400)
        .json({
          message: "New password must be different from current password",
        });
    }
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User account not found" });
    }
    const currentPasswordMatches = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!currentPasswordMatches) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();
    return res.status(200).json({ message: "Password changed successfully" });
  } catch (error) {
    console.error(`Change password failed: ${error.message}`);
    return res.status(500).json({ message: "Unable to change password" });
  }
});

module.exports = router;
