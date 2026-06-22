const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const errorHandler = require("./middlewares/error.middleware");
const { NotFoundError } = require("./utils/customErrors");

const authRoutes = require("./routes/auth.routes");
const slotRoutes = require("./routes/slot.routes");
const appointmentRoutes = require("./routes/appointment.routes");

const app = express();

// Security headers
app.use(helmet());
//cors configuration
app.use(
	cors({
		origin: ["http://localhost:5173", "http://127.0.0.1:5173"], // Vite dev server address
		methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
		allowedHeaders: ["Content-Type", "Authorization"],
		credentials: true,
	})
);

app.use(express.json({ limit: "10kb" }));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/slots", slotRoutes);
app.use("/api/v1/appointments", appointmentRoutes);

app.all("*", (req, res, next) => {
	next(
		new NotFoundError(`Cannot find path '${req.originalUrl}' on this server.`)
	);
});

// Global error handler
app.use(errorHandler);

module.exports = app;
