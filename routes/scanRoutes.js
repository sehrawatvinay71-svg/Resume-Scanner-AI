const express = require("express");
const mongoose = require("mongoose");
const Scan = require("../models/scan");
const authenticate = require("../middleware/authenticate");
const router = express.Router();
router.post("/", authenticate, async (req, res) => {
  try {
    const { jobTitle, jobDescription, score, suggestions } = req.body;
    if (
      !jobTitle?.trim() ||
      !jobDescription?.trim() ||
      typeof score !== "number" ||
      score < 0 ||
      score > 100 ||
      !suggestions ||
      typeof suggestions !== "object"
    ) {
      return res.status(400).json({
        message:
          "Valid job title, job description, score and suggestions are required",
      });
    }
    const scan = new Scan({
      user: req.userId,
      jobTitle: jobTitle.trim(),
      jobDescription: jobDescription.trim(),
      score,
      suggestions,
    });
    await scan.save();
    return res
      .status(201)
      .json({ message: "Result saved successfully", scanId: scan._id });
  } catch (error) {
    console.error(`Save scan failed: ${error.message}`);
    return res.status(500).json({ message: "Unable to save result" });
  }
});

router.get("/", authenticate, async (req, res) => {
  try {
    const scans = await Scan.find({ user: req.userId })
      .select("jobTitle score applicationStatus createdAt updatedAt")
      .sort({ createdAt: -1 });
    return res.status(200).json({ scans });
  } catch (error) {
    console.error(`Load scan history failed: ${error.message}`);
    return res.status(500).json({ message: "Unable to load scan history" });
  }
});

router.get("/:scanId", authenticate, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.scanId)) {
      return res.status(400).json({ message: "Invalid scan ID" });
    }
    const scan = await Scan.findOne({
      _id: req.params.scanId,
      user: req.userId,
    });
    if (!scan) {
      return res.status(404).json({ message: "Saved result not found" });
    }
    return res.status(200).json({ scan });
  } catch (error) {
    console.error(`Load scan details failed: ${error.message}`);
    return res.status(500).json({ message: "Unable to load saved result" });
  }
});

router.patch("/:scanId/application", authenticate, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.scanId)) {
      return res.status(400).json({ message: "Invalid scan ID" });
    }
    const { applicationStatus, employerResponse } = req.body;
    const allowedStatuses = new Set([
      "saved",
      "applied",
      "no_response",
      "interview",
      "rejected",
      "offer",
    ]);
    if (
      !allowedStatuses.has(applicationStatus) ||
      typeof employerResponse !== "string" ||
      employerResponse.length > 10000
    ) {
      return res
        .status(400)
        .json({
          message:
            "Valid application status and employer response are required",
        });
    }
    const scan = await Scan.findOne({
      _id: req.params.scanId,
      user: req.userId,
    });
    if (!scan) {
      return res.status(404).json({ message: "Saved result not found" });
    }
    scan.applicationStatus = applicationStatus;
    scan.employerResponse = employerResponse.trim();
    scan.feedback = null;
    await scan.save();
    return res
      .status(200)
      .json({
        message: "Application details updated",
        applicationStatus: scan.applicationStatus,
        employerResponse: scan.employerResponse,
      });
  } catch (error) {
    console.error(`Update application failed: ${error.message}`);
    return res
      .status(500)
      .json({ message: "Unable to update application details" });
  }
});

module.exports = router;
