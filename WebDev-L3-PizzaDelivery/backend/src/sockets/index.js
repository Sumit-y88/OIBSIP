const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

function initSocketIO(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.CLIENT_URL,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) {
      return next(new Error('UNAUTHENTICATED: Missing token'));
    }

    try {
      const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
      socket.user = {
        id: payload.sub,
        role: payload.role,
      };
      return next();
    } catch {
      return next(new Error('UNAUTHENTICATED: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.user.role === 'admin') {
      socket.join('admins');
    } else {
      socket.join(`user:${socket.user.id}`);
    }
  });

  const emitter = {
    emitOrderCreated(order, customerName) {
      io.to('admins').emit('order:created', {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        customerName,
        totalPaise: order.pricing.totalPaise,
        createdAt: order.createdAt,
      });
    },
    emitOrderStatusUpdated(order) {
      const ownerId = order.user._id ? order.user._id.toString() : order.user.toString();
      io.to(`user:${ownerId}`).to('admins').emit('order:status-updated', {
        orderId: order._id.toString(),
        orderNumber: order.orderNumber,
        status: order.status,
        updatedAt: order.updatedAt,
      });
    },
  };

  return { io, emitter };
}

module.exports = {
  initSocketIO,
};
