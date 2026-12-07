const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const User = require('../models/User');

let io = null;

// JWT-authenticated sockets. Every socket joins a private room per user and a room per role.
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('role isActive name');
      if (!user || !user.isActive) return next(new Error('Invalid user'));
      socket.user = { id: user._id.toString(), role: user.role, name: user.name };
      next();
    } catch (err) {
      next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.user.id}`);
    socket.join(`role:${socket.user.role}`);
    socket.emit('socket:ready', { id: socket.user.id, role: socket.user.role });
  });

  return io;
}

function getIO() {
  return io;
}

function emitToUser(userId, event, payload) {
  if (io && userId) io.to(`user:${userId.toString()}`).emit(event, payload);
}

function emitToRole(role, event, payload) {
  if (io) io.to(`role:${role}`).emit(event, payload);
}

module.exports = { initSocket, getIO, emitToUser, emitToRole };
