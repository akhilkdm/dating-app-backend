const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('Connected to MongoDB'))
.catch(err => console.error('MongoDB connection error:', err));

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api', require('./routes'));

// Socket.io for real-time features
app.set('io', io);

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join user room for private notifications
  socket.on('join_user', (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined their room`);
  });

  // Join match room for chat
  socket.on('join_match', (matchId) => {
    socket.join(matchId);
    console.log(`User joined match room: ${matchId}`);
  });

  // Handle online status
  socket.on('user_online', async (userId) => {
    try {
      await require('./models/User').findByIdAndUpdate(userId, {
        isOnline: true
      });
      socket.broadcast.emit('user_status_changed', { userId, isOnline: true });
    } catch (error) {
      console.error('Error setting user online:', error);
    }
  });

  socket.on('user_offline', async (userId) => {
    try {
      await require('./models/User').findByIdAndUpdate(userId, {
        isOnline: false
      });
      socket.broadcast.emit('user_status_changed', { userId, isOnline: false });
    } catch (error) {
      console.error('Error setting user offline:', error);
    }
  });

  socket.on('disconnect', async () => {
    console.log('User disconnected:', socket.id);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      error: err.message
    });
  }

  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }

  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 3000;

http.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV}`);
});

module.exports = app;