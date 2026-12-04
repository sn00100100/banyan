const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io = null;

function initSocket(httpServer) {
  io = new Server(httpServer, { cors: { origin: '*' } });

  // Authenticate each socket with the same JWT used by the REST API
  io.use((socket, next) => {
    let token = socket.handshake.auth && socket.handshake.auth.token;

    if (!token) {
      const authHeader = socket.handshake.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
      }
    }

    if (!token) return next(new Error('Unauthorized'));

    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      socket.user = { id: payload.id, role: payload.role };
      next();
    } catch (err) {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', socket => {
    socket.join('user:' + socket.user.id);
    console.log(`Socket connected: user ${socket.user.id}`);

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: user ${socket.user.id}`);
    });
  });

  return io;
}

function emitToUser(userId, event, payload) {
  if (!io) return;
  io.to('user:' + userId).emit(event, payload);
}

module.exports = { initSocket, emitToUser };
