const express = require('express');
const multer = require('multer');
const path = require('path');
const {
  getProfile,
  updateProfile,
  updatePreferences,
  uploadProfilePicture
} = require('../controllers/profileController');
const auth = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

router.use(auth);

router.get('/', getProfile);
router.put('/', updateProfile);
router.put('/preferences', updatePreferences);
router.post('/upload-picture', upload.single('profilePicture'), uploadProfilePicture);

module.exports = router;