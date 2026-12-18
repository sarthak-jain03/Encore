export function fail(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

export function validateCount(value, min = 1) {
  if (!Number.isInteger(value) || value < min || value > 1000000) {
    fail("Count must be a whole number from " + min + " to 1,000,000");
  }
}
