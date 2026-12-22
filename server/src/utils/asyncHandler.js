// Wraps an async route handler so rejected promises reach the error middleware
// instead of crashing the process (Express 4 does not do this by itself).
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;
