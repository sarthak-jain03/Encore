export function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}
export const route = (fn) => (req, res, next) =>
  Promise.resolve()
    .then(() => fn(req, res, next))
    .catch(next);

export function count(value, min = 1) {
  check(
    Number.isSafeInteger(value) && value >= min && value <= 1000000,
    "Count must be a whole number from " + min + " to 1,000,000"
  );
  return value;
}
