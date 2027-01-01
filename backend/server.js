
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const http = require("http");
const path = require("path");

dotenv.config();

// CONFIG
const config = require("./config/config");
const connectDB = require("./config/db");

// MIDDLEWARE
const logger = require("./Middleware/logger");
const errorMiddleware = require("./Middleware/errorMiddleware");

// ROUTES
const callRoutes = require("./router/callRouter");
const userRoutes = require("./router/userRouter");
const messageRoutes = require("./router/userMessage");
const groupRoutes = require("./router/groupRoutes");

// SOCKET
const { initializeSocket } = require("./socket/socket");

const app = express();

// CORS CONFIGURATION

const allowedOrigins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://192.168.1.8:3000",
    "http://192.168.1.10:3000",
    process.env.FRONTEND_URL
].filter(Boolean);

app.use(
    cors({
        origin: allowedOrigins,
        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS"
        ],
        credentials: true
    })
);

// BODY PARSER

app.use(express.json());

app.use(
    express.urlencoded({
        extended: true
    })
);

// STATIC UPLOAD FILES

app.use(
    "/uploads",
    express.static(
        path.join(__dirname, "uploads")
    )
);

// LOGGER

app.use(logger);

// API ROUTES

app.use("/api/users", userRoutes);

app.use("/api/messages", messageRoutes);

app.use("/api/groups", groupRoutes);

app.use("/api/calls", callRoutes);

// API HEALTH CHECK

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Real-Time Chat API Running"
    });
});

// AUDIO ROUTE DEBUG

app.get("/api/audio-route-check", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Audio route server is running"
    });
});

// 404 HANDLER
// MUST BE AFTER ALL ROUTES

app.use((req, res, next) => {
    console.log(
        "ROUTE NOT FOUND:",
        req.method,
        req.originalUrl
    );

    const error = new Error("Route not found");
    error.statusCode = 404;

    next(error);
});

// ERROR HANDLER

app.use(errorMiddleware);

// HTTP SERVER

const server = http.createServer(app);

// SOCKET.IO INITIALIZATION

const io = initializeSocket(server);

app.set("io", io);

// START SERVER

const startServer = async () => {
    try {
        await connectDB();

        const PORT = process.env.PORT || 5000;

        server.listen(PORT, "0.0.0.0", () => {
            console.log("Real-Time Chat Backend Started");
            console.log(`Server running on port ${PORT}`);
            console.log("MongoDB connected");
            console.log("Socket.IO initialized");
            console.log("Message routes loaded");
            console.log("Audio upload route: /api/messages/upload-audio");
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error
        );

        process.exit(1);
    }
};

startServer();
