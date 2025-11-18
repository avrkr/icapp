import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';

// Routes
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import chatRoutes from './routes/chat.js';

// Middleware
import { protect } from './middleware/auth.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// Socket.io for real-time features
const onlineUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('user-online', (userId) => {
    onlineUsers.set(userId, socket.id);
    socket.userId = userId;
    io.emit('online-users', Array.from(onlineUsers.keys()));
  });

  socket.on('join-room', (room) => {
    socket.join(room);
  });

  socket.on('send-message', (data) => {
    // Emit to everyone in the room (including the sender) so the sender also receives their message
    io.in(data.room).emit('receive-message', data);

    // Also forward directly to the recipient socket if they're online but NOT in the room
    const receiverId = data.receiverId || (data.receiver && (data.receiver._id || data.receiver.id));
    if (receiverId) {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        const receiverSocket = io.sockets.sockets.get(receiverSocketId);
        const isInRoom = receiverSocket ? receiverSocket.rooms.has(data.room) : false;
        if (!isInRoom) {
          io.to(receiverSocketId).emit('receive-message', data);
        }
      }
    }
  });

  socket.on('request-attention', (data) => {
    // Emit to everyone in the room (including sender)
    io.in(data.room).emit('attention-requested', data);

    // Also forward to recipient socket if online but not in the room
    const receiverId = data.receiverId || (data.receiver && (data.receiver._id || data.receiver.id));
    if (receiverId) {
      const receiverSocketId = onlineUsers.get(receiverId);
      if (receiverSocketId) {
        const receiverSocket = io.sockets.sockets.get(receiverSocketId);
        const isInRoom = receiverSocket ? receiverSocket.rooms.has(data.room) : false;
        if (!isInRoom) {
          io.to(receiverSocketId).emit('attention-requested', data);
        }
      }
    }
  });

  socket.on('typing-start', (data) => {
    socket.to(data.room).emit('user-typing', data);
  });

  socket.on('typing-stop', (data) => {
    socket.to(data.room).emit('user-stop-typing', data);
  });

  socket.on('disconnect', () => {
    if (socket.userId) {
      onlineUsers.delete(socket.userId);
      io.emit('online-users', Array.from(onlineUsers.keys()));
    }
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;