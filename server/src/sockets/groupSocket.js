import { Server } from 'socket.io';
import { env } from '../config/env.js';

let ioInstance = null;

export function attachSocketServer(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.isProd ? [env.clientUrl, env.serverUrl] : true,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  ioInstance.on('connection', (socket) => {
    socket.on('group:join', (code) => {
      if (!code) return;
      const room = `group:${String(code).toUpperCase()}`;
      socket.join(room);
      socket.emit('group:joined', { code: String(code).toUpperCase() });
    });

    socket.on('group:leave', (code) => {
      if (!code) return;
      socket.leave(`group:${String(code).toUpperCase()}`);
    });
  });

  return ioInstance;
}

export function emitGroupUpdate(code, payload) {
  if (!ioInstance || !code) return;
  ioInstance.to(`group:${String(code).toUpperCase()}`).emit('group:updated', payload);
}
