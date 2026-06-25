require("dotenv").config();
const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const path = require("path");
const fs = require("fs");
const multer = require("multer");
const upload = multer({ dest: "uploads/" });
const cors = require("cors");
const os = require("os");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Enable CORS
app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Get local IP address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
}

const PORT = process.env.PORT || 3001;
const localIP = getLocalIP();

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send("Something broke!");
});

// Serve static files from the React app
app.use(express.static(path.join(__dirname, "client/build")));

// API routes
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).send("No file uploaded");
  }
  res.json({ filename: req.file.filename });
});

// Store connected users and notices
let connectedUsers = [];
let notices = [];

// Socket.io connection handling
io.on("connection", (socket) => {
  console.log("New client connected");

  // Handle user authentication
  socket.on("authenticate", (userData) => {
    console.log("User authenticated:", userData);
    const user = {
      id: userData.id,
      name: userData.name,
      socketId: socket.id,
    };

    // Remove any existing user with the same ID
    connectedUsers = connectedUsers.filter((u) => u.id !== user.id);

    // Add the new user
    connectedUsers.push(user);

    // Send existing notices to the new user
    socket.emit("syncNotices", notices);

    // Broadcast updated user list
    io.emit("userList", connectedUsers);
    console.log("Updated user list:", connectedUsers);
  });

  // Handle public notices
  socket.on("send_notice", (notice) => {
    console.log("Received notice:", notice);
    notice.timestamp = new Date();
    notices.push(notice);
    io.emit("new_notice", notice);
  });

  // Handle private messages
  socket.on("private_message", (data) => {
    console.log("Private message:", data);
    const sender = connectedUsers.find((user) => user.socketId === socket.id);
    const receiver = connectedUsers.find(
      (user) => user.id === data.recipientId,
    );

    if (sender && receiver) {
      const message = {
        from: {
          id: sender.id,
          name: sender.name,
        },
        to: {
          id: receiver.id,
          name: receiver.name,
        },
        message: data.message,
        timestamp: new Date(),
      };

      // Send to receiver
      io.to(receiver.socketId).emit("new_message", message);

      // Also send back to sender
      socket.emit("new_message", message);
    }
  });

  // Handle ragging alerts
  socket.on("ragging_alert", (data) => {
    console.log("Ragging alert:", data);
    const sender = connectedUsers.find((user) => user.socketId === socket.id);
    if (sender) {
      const alert = {
        from: {
          id: sender.id,
          name: sender.name,
        },
        message: `URGENT: Ragging Alert from ${sender.name} (ID: ${sender.id})! Please help immediately!`,
        timestamp: new Date(),
      };
      io.emit("new_ragging_alert", alert);
    }
  });

  // Handle disconnection
  socket.on("disconnect", () => {
    console.log("Client disconnected");
    // Remove user from connected users
    connectedUsers = connectedUsers.filter(
      (user) => user.socketId !== socket.id,
    );
    // Broadcast updated user list
    io.emit("userList", connectedUsers);
  });
});

// The "catchall" handler: for any request that doesn't
// match one above, send back React's index.html file.
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "client/build/index.html"));
});

// Start the server
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running at:
- Local: http://localhost:${PORT}
- Network: http://${localIP}:${PORT}

To connect other devices:
1. Make sure all devices are on the same WiFi network
2. Enter http://${localIP}:${PORT} in the address bar`);
});
