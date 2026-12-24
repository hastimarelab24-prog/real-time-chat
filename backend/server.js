
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const path = require("path");

dotenv.config();

const config = require("./config/config");
const connectDB = require("./config/db");

const logger = require("./Middleware/logger");
const errorMiddleware = require("./Middleware/errorMiddleware");

const callRoutes = require("./router/callRouter");
const userRoutes = require("./router/userRouter");
const messageRoutes = require("./router/userMessage");
const groupRoutes = require("./router/groupRoutes");

const { initializeSocket } = require("./socket/socket");

const app = express();

// Allowed frontend origins
const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://192.168.1.8:3000",
  "http://192.168.1.10:3000",
  process.env.FRONTEND_URL,
].filter(Boolean);

// Express CORS
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

app.use(logger);

// Routes
app.use("/api/groups", groupRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/calls", callRoutes);

// API health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Real-Time Chat API Running",
  });
});

// 404 Handler
app.use((req, res, next) => {
  const error = new Error("Route not found");
  error.statusCode = 404;
  next(error);
});

// Error Handler
app.use(errorMiddleware);

// Create HTTP server FIRST
const server = http.createServer(app);

// Initialize Socket.IO ONLY ONCE
const io = initializeSocket(server);

app.set("io", io);

// Start server
const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    server.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
      console.log("MongoDB connected");
      console.log("Socket.IO initialized");
    });
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

startServer();
