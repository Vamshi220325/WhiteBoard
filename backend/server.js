
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dns = require("dns");
const dotenv = require("dotenv");
const { Server } = require("socket.io");
const http = require("http");
const jwt = require("jsonwebtoken");

// Load environment variables before routes/controllers read them
dotenv.config();

const connectToDB = require("./config/db");
const Canvas = require("./models/canvasModel");

const userRoutes = require("./routes/userRoutes");
const canvasRoutes = require("./routes/canvasRoutes");

// DNS configuration
dns.setServers(["8.8.8.8", "8.8.4.4"]);

// Environment variables
const PORT = process.env.PORT || 5000;
const SECRET_KEY = process.env.SECRET_KEY;
const CLIENT_URL = process.env.CLIENT_URL;

if (!SECRET_KEY) {
    throw new Error("SECRET_KEY is missing from environment variables");
}

// Allowed frontend origins
const allowedOrigins = [
    "http://localhost:3000",
    CLIENT_URL ? CLIENT_URL.replace(/\/+$/, "") : undefined
].filter(Boolean);

// Initialize Express
const app = express();

// Middleware
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}));

app.use(express.json());

// Routes
app.use("/api/users", userRoutes);
app.use("/api/canvas", canvasRoutes);

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.IO
const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
    }
});

// In-memory canvas data
let canvasData = {};

// Socket.IO connection
io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    socket.on("joinCanvas", async ({ canvasId }) => {
        console.log("Joining canvas:", canvasId);

        try {
            const authHeader = socket.handshake.headers.authorization;

            if (!authHeader || !authHeader.startsWith("Bearer ")) {
                console.log("No token provided.");

                socket.emit("unauthorized", {
                    message: "Access Denied: No Token"
                });

                return;
            }

            const token = authHeader.split(" ")[1];
            const decoded = jwt.verify(token, SECRET_KEY);
            const userId = decoded.userId;

            console.log("User ID:", userId);

            const canvas = await Canvas.findById(canvasId);

            if (
                !canvas ||
                (
                    String(canvas.owner) !== String(userId) &&
                    !canvas.shared.includes(userId)
                )
            ) {
                console.log("Unauthorized access.");

                socket.emit("unauthorized", {
                    message: "You are not authorized to join this canvas."
                });

                return;
            }

            socket.join(canvasId);

            console.log(`User ${socket.id} joined canvas ${canvasId}`);

            if (canvasData[canvasId]) {
                socket.emit("loadCanvas", canvasData[canvasId]);
            } else {
                socket.emit("loadCanvas", canvas.elements);
            }

        } catch (error) {
            console.error("Error joining canvas:", error);

            socket.emit("error", {
                message: "An error occurred while joining the canvas."
            });
        }
    });

    socket.on("drawingUpdate", async ({ canvasId, elements }) => {
        try {
            canvasData[canvasId] = elements;

            socket.to(canvasId).emit("receiveDrawingUpdate", elements);

            const canvas = await Canvas.findById(canvasId);

            if (canvas) {
                await Canvas.findByIdAndUpdate(
                    canvasId,
                    { elements },
                    { new: true }
                );
            }

        } catch (error) {
            console.error("Error updating canvas:", error);
        }
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});

// Connect database and start server
const startServer = async () => {
    try {
        await connectToDB();

        server.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Failed to start server:", error);
        process.exit(1);
    }
};

startServer();
