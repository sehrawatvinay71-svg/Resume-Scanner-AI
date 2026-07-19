const mongoose = require("mongoose");

const scanSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      index: true,
    },
    jobTitle: { type: String, required: true, trim: true, maxlength: 150 },
    jobDescription: { type: String, required: true, maxlength: 30000 },
    score: { type: Number, required: true, min: 0, max: 100 },
    suggestions: { type: mongoose.Schema.Types.Mixed, required: true },
    applicationStatus: {
      type: String,
      enum: [
        "saved",
        "applied",
        "no_response",
        "interview",
        "rejected",
        "offer",
      ],
      default: "saved",
    },
    employerResponse: { type: String, default: "", maxlength: 10000 },
    feedback: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true },
);


module.exports = mongoose.model("Scan", scanSchema);