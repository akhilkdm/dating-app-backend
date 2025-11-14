const express = require('express');
const authRoutes = require('./auth');
const profileRoutes = require('./profile');
const matchRoutes = require('./matches');
const chatRoutes = require('./chat');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/matches', matchRoutes);
router.use('/chat', chatRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Dating App API is running',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;