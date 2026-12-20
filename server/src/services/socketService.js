import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';

let ioInstance = null;

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientUrls,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  // Authenticate every Socket.IO connection with JWT and isolate into user:<userId> room
  ioInstance.use(async (socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization;
      const token = authToken || (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ') ? headerAuth.slice(7).trim() : null);

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const payload = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(payload.sub).select('_id email name');
      if (!user) {
        return next(new Error('User not found'));
      }

      socket.userId = user._id.toString();
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const room = `user:${socket.userId}`;
    socket.join(room);
    socket.emit('connected', { userId: socket.userId });
  });

  return ioInstance;
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
}
