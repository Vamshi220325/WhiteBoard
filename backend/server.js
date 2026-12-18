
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

// Allowed frontend origins. CLIENT_URL may list several sites, comma-separated.
const allowedOrigins = [
    "http://localhost:3000",
    ...(CLIENT_URL || "").split(",").map((url) => url.trim().replace(/\/+$/, ""))
].filter(Boolean);

// The Vercel projects deployed from this repo, including their preview URLs
// (e.g. white-board-git-<branch>-vamshi-krishnas-projects-62bab8b1.vercel.app).
const VERCEL_ORIGIN =
    /^https:\/\/(white-board|white-board-b4xz|white-board-i63w|whiteboard-whiteboard-tutorial)(-[a-z0-9-]+-vamshi-krishnas-projects-62bab8b1)?\.vercel\.app$/;

const isAllowedOrigin = (origin, callback) => {
    // No Origin header: same-origin or non-browser clients (curl, health checks).
    if (!origin || allowedOrigins.includes(origin) || VERCEL_ORIGIN.test(origin)) {
        return callback(null, true);
    }
    return callback(null, false);
};

// Initialize Express
const app = express();

// Middleware
app.use(cors({
    origin: isAllowedOrigin,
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
        origin: isAllowedOrigin,
        methods: ["GET", "POST", "PUT", "DELETE"],
        credentials: true
    }
});

// In-memory canvas data: the latest elements of every active board.
let canvasData = {};

// Batch database writes per board. Every pointer move used to trigger a permission
// lookup plus an update against MongoDB; now the latest elements are saved once the
// board has been quiet for SAVE_DELAY ms, and at least every MAX_SAVE_WAIT ms while
// drawing continues.
const SAVE_DELAY = 700;
const MAX_SAVE_WAIT = 3000;
const pendingSaves = new Map(); // canvasId -> { timer, firstQueuedAt }

const saveNow = async (canvasId) => {
    const entry = pendingSaves.get(canvasId);
    if (entry) clearTimeout(entry.timer);
    pendingSaves.delete(canvasId);
    try {
        await Canvas.findByIdAndUpdate(canvasId, {
            $set: { elements: canvasData[canvasId], updatedAt: new Date() }
        });
    } catch (error) {
        console.error("Failed to save canvas", canvasId, error.message);
    }
};

const scheduleSave = (canvasId) => {
    const now = Date.now();
    const entry = pendingSaves.get(canvasId);
    const firstQueuedAt = entry ? entry.firstQueuedAt : now;
    if (entry) clearTimeout(entry.timer);
    const delay = Math.max(0, Math.min(SAVE_DELAY, firstQueuedAt + MAX_SAVE_WAIT - now));
    pendingSaves.set(canvasId, {
        firstQueuedAt,
        timer: setTimeout(() => saveNow(canvasId), delay)
    });
};

// Write anything still pending before the process exits (e.g. on redeploy).
["SIGINT", "SIGTERM"].forEach((signal) =>
    process.on(signal, async () => {
        await Promise.all([...pendingSaves.keys()].map(saveNow));
        process.exit(0);
    })
);

// Socket.IO connection

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    // Read token from Socket.IO auth payload
    const token = socket.handshake.auth?.token;

    if (!token) {
        console.log("Socket authentication failed: No token");
        socket.disconnect();
        return;
    }

    let userId;

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        userId = decoded.userId;
        console.log("Socket authenticated:", userId);
    } catch (error) {
        console.log("Socket authentication failed:", error.message);
        socket.disconnect();
        return;
    }

    socket.on("joinCanvas", async ({ canvasId }) => {
        console.log("Joining canvas:", canvasId);

        try {
            const canvas = await Canvas.findById(canvasId);

            if (!canvas) {
                socket.emit("unauthorized", {
                    message: "Canvas not found"
                });
                return;
            }

            const isOwner = String(canvas.owner) === String(userId);

            const isShared = canvas.shared.some(
                (sharedUserId) => String(sharedUserId) === String(userId)
            );

            if (!isOwner && !isShared) {
                console.log("Unauthorized canvas access:", userId);

                socket.emit("unauthorized", {
                    message: "You are not authorized to edit this canvas."
                });
                return;
            }

            // Leave the previous board's room first, so switching boards stops
            // delivering the old board's updates to this socket.
            for (const room of socket.rooms) {
                if (room !== socket.id && room !== String(canvasId)) socket.leave(room);
            }
            socket.join(String(canvasId));

            console.log(`User ${userId} joined canvas ${canvasId}`);

            // Prefer the in-memory copy: the database is written with a short delay.
            socket.emit("loadCanvas", canvasData[canvasId] || canvas.elements || []);

        } catch (error) {
            console.error("Error joining canvas:", error);
            socket.emit("error", {
                message: "Could not join canvas"
            });
        }
    });

    socket.on("drawingUpdate", ({ canvasId, elements }) => {
        // Access was checked when the socket joined the board's room, so only
        // sockets in that room may write (no database lookup per pointer move).
        if (!canvasId || !Array.isArray(elements) || !socket.rooms.has(String(canvasId))) {
            return;
        }

        canvasData[canvasId] = elements;
        socket.to(String(canvasId)).emit("receiveDrawingUpdate", elements);
        scheduleSave(canvasId);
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
