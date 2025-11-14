const express = require('express');
const {
  getMessages,
  sendMessage
} = require('../controllers/chatController');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/:matchId/messages', getMessages);
router.post('/:matchId/messages', sendMessage);

module.exports = router;