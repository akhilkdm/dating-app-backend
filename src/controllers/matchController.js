const MatchmakingService = require('../services/matchmakingService');
const NotificationService = require('../services/notificationService');
const User = require('../models/User');
const Match = require('../models/Match');

const getPotentialMatches = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const matches = await MatchmakingService.findPotentialMatches(
      req.user._id,
      page,
      limit
    );

    res.json({
      success: true,
      data: {
        matches,
        pagination: {
          page,
          limit,
          hasMore: matches.length === limit
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch potential matches',
      error: error.message
    });
  }
};

const likeUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (currentUserId.toString() === userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot like yourself'
      });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if already liked
    const alreadyLiked = await User.findOne({
      _id: currentUserId,
      'likes.userId': userId
    });

    if (alreadyLiked) {
      return res.status(400).json({
        success: false,
        message: 'User already liked'
      });
    }

    // Add to likes
    await User.findByIdAndUpdate(currentUserId, {
      $push: { likes: { userId } }
    });

    // Check for mutual like (match)
    const isMutualLike = await User.findOne({
      _id: userId,
      'likes.userId': currentUserId
    });

    if (isMutualLike) {
      const match = await MatchmakingService.createMatch(currentUserId, userId);
      
      // Send notifications
      await NotificationService.sendMatchNotification(currentUserId, userId);
      await NotificationService.sendMatchNotification(userId, currentUserId);

      // Emit real-time match event
      req.app.get('io').to([currentUserId.toString(), userId]).emit('new_match', {
        matchId: match._id,
        users: [currentUserId, userId]
      });

      return res.json({
        success: true,
        message: "It's a match!",
        data: { match: true, matchId: match._id }
      });
    }

    res.json({
      success: true,
      message: 'Like recorded',
      data: { match: false }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to like user',
      error: error.message
    });
  }
};

const dislikeUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    if (currentUserId.toString() === userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot dislike yourself'
      });
    }

    // Add to dislikes
    await User.findByIdAndUpdate(currentUserId, {
      $push: { dislikes: { userId } }
    });

    res.json({
      success: true,
      message: 'Dislike recorded'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to dislike user',
      error: error.message
    });
  }
};

const getMatches = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('matches.userId', 'name profilePicture gender DOB isOnline')
      .select('matches');

    const matches = user.matches.map(match => ({
      matchId: match._id,
      user: match.userId,
      timestamp: match.timestamp
    }));

    res.json({
      success: true,
      data: { matches }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch matches',
      error: error.message
    });
  }
};

module.exports = {
  getPotentialMatches,
  likeUser,
  dislikeUser,
  getMatches
};