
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

const userRoutes = require("./router/userRouter");
const messageRoutes = require("./router/userMessage");
const groupRoutes = require("./router/groupRoutes");

const { initializeSocket } = require("./socket/socket");

const app = express();

const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://192.168.1.10:3000",
];

const server = http.createServer(app);

// CORS
app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    credentials: true,
  })
);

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

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Real-Time Chat API Running",
  });
});

// 404
app.use((req, res, next) => {
  const error = new Error("Route not found");
  error.statusCode = 404;
  next(error);
});

app.use(errorMiddleware);
// Keep your existing middleware and routes.

const io = initializeSocket(server);
app.set("io", io);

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