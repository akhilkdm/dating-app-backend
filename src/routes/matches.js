const express = require('express');
const {
  getPotentialMatches,
  likeUser,
  dislikeUser,
  getMatches
} = require('../controllers/matchController');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/potential', getPotentialMatches);
router.post('/like/:userId', likeUser);
router.post('/dislike/:userId', dislikeUser);
router.get('/my-matches', getMatches);

module.exports = router;