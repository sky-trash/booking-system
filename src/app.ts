import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { initializeDatabase, testConnection } from "./config/database";
import bookingRoutes from "./routes/bookingRoutes";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.static("public"));

// Лимит запросов
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000, 
  message: {
    success: false,
    error: 'Too many requests, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// Routes
app.use("/api/bookings", bookingRoutes);

app.get("/health", async (req, res) => {
  const dbStatus = await testConnection();

  res.status(dbStatus ? 200 : 503).json({
    status: dbStatus ? "OK" : "Service Unavailable",
    timestamp: new Date().toISOString(),
    database: dbStatus ? "Connected" : "Disconnected",
    environment: process.env.NODE_ENV || "development",
  });
});

app.get("/", (req, res) => {
  res.json({
    message: "Booking System API",
    endpoints: {
      health: "/health",
      reserve: "/api/bookings/reserve",
      eventInfo: "/api/bookings/events/:id",
    },
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.originalUrl} not found`,
  });
});

app.use(errorHandler);

const startServer = async (): Promise<void> => {
  try {
    console.log("Starting server initialization...");

    // Инициализируем базу данных
    await initializeDatabase();

    // Проверяем подключение к БД
    const dbConnected = await testConnection();
    if (!dbConnected) {
      throw new Error("Failed to connect to database");
    }

    // Запускаем сервер
    app.listen(PORT, () => {
      console.log(`
Server is running!
Port: ${PORT}
Environment: ${process.env.NODE_ENV || "development"}
API Health: http://localhost:${PORT}/health
API Endpoint: http://localhost:${PORT}/api/bookings/reserve
      `);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

startServer();

export default app;
