const express = require("express");
const multer = require("multer");
const path = require("path");
const config = require("../config/env");
const router = express.Router();
const storage = multer.memoryStorage();
const allowedExtensions = new Set([".pdf", ".docx"]);
const allowedMimeTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const upload = multer({
  storage,
  limits: { fileSize: config.maxResumeSizeBytes },
});

router.post("/", (req, res) => {
  upload.single("resume")(req, res, async (error) => {
    if (
      error instanceof multer.MulterError &&
      error.code === "LIMIT_FILE_SIZE"
    ) {
      return res.status(413).json({
        message: `Resume must be smaller than ${config.maxResumeSizeMb} MB`,
      });
    }
    if (error) {
      return res.status(400).json({ message: "Resume upload failed" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Resume file is required" });
    }
    const extension = path.extname(req.file.originalname).toLowerCase();
    if (
      !allowedExtensions.has(extension) ||
      !allowedMimeTypes.has(req.file.mimetype)
    ) {
      return res
        .status(415)
        .json({ message: "Only PDF and DOCX resumes are allowed " });
    }
    const isPdf = extension === ".pdf";
    const hasPdfSignature =
      req.file.buffer.subarray(0, 5).toString() === "%PDF-";
    const hasZipSignature = req.file.buffer.subarray(0, 2).toString() === "PK";
    const hasDocxDocument = req.file.buffer.includes(
      Buffer.from("word/document.xml"),
    );
    const hasValidSignature = isPdf
      ? hasPdfSignature
      : hasZipSignature && hasDocxDocument;
    if (!hasValidSignature) {
      return res
        .status(415)
        .json({ message: "Resume content does not match its file type" });
    }
    const jobDescription = req.body.jobDescription?.trim();
    const jobTitle = req.body.jobTitle?.trim();
    if (!jobDescription) {
      return res.status(400).json({ message: "Job description is required" });
    }
    if (!jobTitle)
      return res.status(400).json({ message: "Job title is required" });
    const pythonForm = new FormData();
    pythonForm.append(
      "resume",
      new Blob([req.file.buffer], { type: req.file.mimetype }),
      req.file.originalname,
    );
    pythonForm.append("jobDescription", jobDescription);
    pythonForm.append("jobTitle", jobTitle);
    try {
      const pythonResponse = await fetch(
        `${config.pythonServiceUrl}/analyze/features`,
        {
          method: "POST",
          body: pythonForm,
          signal: AbortSignal.timeout(config.pythonServiceTimeoutMs),
        },
      );
      const pythonResult = await pythonResponse.json();
      if (!pythonResponse.ok)
        return res
          .status(pythonResponse.status >= 500 ? 502 : pythonResponse.status)
          .json({
            message:
              typeof pythonResult.detail === "string"
                ? pythonResult.detail
                : "Resume processing failed",
          });
      return res.status(200).json(pythonResult);
    } catch (error) {
      if (error.name === "TimeoutError" || error.name === "AbortError")
        return res.status(504).json({ message: "Resume processing timed out" });
      return res
        .status(502)
        .json({ message: "Resume processing service is unavailable" });
    }
  });
});

module.exports = router;
