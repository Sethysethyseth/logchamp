module.exports = function errorHandler(err, req, res, next) {
  console.error("🔥 ERROR:", err);
  console.error("STACK:", err.stack);

  const status = err.status || err.statusCode || 500;
  // A 5xx message can carry internals (Prisma errors name tables and
  // columns), so only client errors echo their message.
  res.status(status).json({
    error:
      status < 500 && err.message ? err.message : "Internal Server Error",
  });
};
