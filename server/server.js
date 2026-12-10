const express = require("express");
const cors = require("cors");
const routes = require("./routes/platformRoutes");
const app = express();
app.use(
  cors({
    origin:
      process.env.CLIENT_ORIGIN || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
  }),
);
app.use(express.json({ limit: "64kb" }));
app.use("/api/auth",require("./auth").auth);
app.use("/api", routes);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Unknown API route." }),
);
app.use((err, req, res, next) => {
  const invalid = /^(22|23)/.test(err.code || "");
  const status = err.statusCode || (invalid ? 400 : 503);
  if (status >= 500) {
    console.error("Database/API failure:", {
      method: req.method,
      path: req.originalUrl,
      code: err.code || null,
      name: err.name,
      message: err.message,
    });
  }
  res
    .status(status)
    .json({
      error: err.statusCode
        ? err.message
        : invalid
          ? "Invalid field value or database constraint."
          : "Database unavailable. Check the connection and portal migration.",
    });
});
if (require.main === module)
  app.listen(process.env.PORT || 5000, "127.0.0.1", () =>
    console.log(
      "GoviRoute API listening on port " + (process.env.PORT || 5000),
    ),
  );
module.exports = app;
