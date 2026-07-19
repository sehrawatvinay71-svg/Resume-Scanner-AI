function readPositiveInteger(name, fallback) {
  const rawValue = process.env[name];

  if (rawValue === undefined || rawValue === "") {
    return fallback;
  }

  const parsedValue = Number.parseInt(rawValue, 10);

  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }

  return parsedValue;
}

const maxResumeSizeMb = readPositiveInteger("MAX_RESUME_SIZE_MB", 5);

module.exports = Object.freeze({
  port: readPositiveInteger("PORT", 3010),
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  pythonServiceUrl:
    process.env.PYTHON_SERVICE_URL || "http://127.0.0.1:8000",
  pythonServiceTimeoutMs: readPositiveInteger(
    "PYTHON_SERVICE_TIMEOUT_MS",
    60_000,
  ),
  maxResumeSizeBytes: maxResumeSizeMb * 1024 * 1024,
  maxResumeSizeMb,
});

