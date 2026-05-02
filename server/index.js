require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { initDb } = require('./db');

const authRoutes = require('./routes/auth');
const serverRoutes = require('./routes/servers');
const messageRoutes = require('./routes/messages');
const logRoutes = require('./routes/logs');
const friendRoutes = require('./routes/friends');
const { authenticateSocket } = require('./middleware/auth');
const Message = require('./models/Message');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/servers', serverRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/friends', friendRoutes);

const onlineUsers = new Map();

io.use(authenticateSocket);

io.on('connection', (socket) => {
  console.log('Пользователь подключен:', socket.user.username);
  
  onlineUsers.set(socket.user.id, {
    socketId: socket.id,
    username: socket.user.username,
    avatar: socket.user.avatar
  });

  io.emit('users:online', Array.from(onlineUsers.values()));

  socket.on('join:server', (serverId) => {
    socket.join(`server:${serverId}`);
  });

  socket.on('join:channel', (channelId) => {
    console.log('👤', socket.user.username, 'присоединился к каналу:', channelId);
    socket.join(`channel:${channelId}`);
  });

  socket.on('message:send', async (data) => {
    try {
      console.log('📩 Получено сообщение от', socket.user.username, ':', data);
      const message = Message.create(
        data.content,
        socket.user.id,
        parseInt(data.channelId),
        parseInt(data.serverId)
      );

      console.log('💾 Созданное сообщение:', message);

      if (message) {
        // Отправляем ВСЕМ в канале, включая отправителя
        io.to(`channel:${data.channelId}`).emit('message:new', message);
        console.log('✅ Сообщение отправлено в канал:', data.channelId);
      } else {
        console.error('❌ Не удалось создать сообщение');
      }
    } catch (error) {
      console.error('❌ Ошибка отправки сообщения:', error);
    }
  });

  socket.on('typing:start', (data) => {
    socket.to(`channel:${data.channelId}`).emit('typing:user', {
      username: socket.user.username,
      channelId: data.channelId
    });
  });

  socket.on('disconnect', () => {
    onlineUsers.delete(socket.user.id);
    io.emit('users:online', Array.from(onlineUsers.values()));
    console.log('Пользователь отключен:', socket.user.username);
  });
});

// Голосовые каналы
const voiceChannels = new Map();

io.on('connection', (socket) => {
  socket.on('voice:join', ({ channelId, userId, username, avatar }) => {
    socket.join(`voice:${channelId}`);
    
    if (!voiceChannels.has(channelId)) {
      voiceChannels.set(channelId, []);
    }
    
    const users = voiceChannels.get(channelId);
    users.push({ socketId: socket.id, userId, username, avatar });
    
    socket.to(`voice:${channelId}`).emit('voice:user-joined', {
      signal: null,
      callerID: socket.id,
      username,
      avatar
    });
    
    io.to(socket.id).emit('voice:users', users);
  });

  socket.on('voice:signal', ({ userToSignal, callerID, signal }) => {
    io.to(userToSignal).emit('voice:user-joined', { signal, callerID });
  });

  socket.on('voice:return-signal', ({ signal, callerID }) => {
    io.to(callerID).emit('voice:signal', { id: socket.id, signal });
  });

  socket.on('voice:leave', (channelId) => {
    socket.leave(`voice:${channelId}`);
    
    if (voiceChannels.has(channelId)) {
      const users = voiceChannels.get(channelId);
      const filtered = users.filter(u => u.socketId !== socket.id);
      voiceChannels.set(channelId, filtered);
      
      socket.to(`voice:${channelId}`).emit('voice:user-left', socket.id);
    }
  });
});

const PORT = process.env.PORT || 5000;

initDb().then(() => {
  console.log('База данных инициализирована');
  server.listen(PORT, () => {
    console.log(`Сервер запущен на порту ${PORT}`);
  });
}).catch(err => {
  console.error('Ошибка инициализации БД:', err);
});
