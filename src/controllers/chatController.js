const Message = require('../models/Message');
const Match = require('../models/Match');
const NotificationService = require('../services/notificationService');

const getMessages = async (req, res) => {
  try {
    const { matchId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    // Verify user is part of the match
    const match = await Match.findOne({
      _id: matchId,
      users: req.user._id
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found'
      });
    }

    const skip = (page - 1) * limit;

    const messages = await Message.find({ matchId })
      .populate('senderId', 'name profilePicture')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Mark messages as read
    await Message.updateMany(
      {
        matchId,
        senderId: { $ne: req.user._id },
        isRead: false
      },
      { isRead: true }
    );

    res.json({
      success: true,
      data: {
        messages: messages.reverse(),
        pagination: {
          page,
          limit,
          hasMore: messages.length === limit
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { matchId } = req.params;
    const { content } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Message content is required'
      });
    }

    // Verify user is part of the match
    const match = await Match.findOne({
      _id: matchId,
      users: req.user._id,
      isActive: true
    });

    if (!match) {
      return res.status(404).json({
        success: false,
        message: 'Match not found or inactive'
      });
    }

    const message = new Message({
      matchId,
      senderId: req.user._id,
      content: content.trim()
    });

    await message.save();
    await message.populate('senderId', 'name profilePicture');

    // Update match last activity
    await Match.findByIdAndUpdate(matchId, {
      lastActivity: new Date()
    });

    // Send notification to the other user
    const otherUserId = match.users.find(
      userId => userId.toString() !== req.user._id.toString()
    );

    await NotificationService.sendMessageNotification(
      matchId,
      req.user._id,
      content
    );

    // Emit real-time message
    req.app.get('io').to(matchId).emit('new_message', {
      message,
      matchId
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: { message }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
};

module.exports = {
  getMessages,
  sendMessage
};