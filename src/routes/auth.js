const express = require("express");
const {
  register,
  verifyOTP,
  googleLogin,
} = require("../controllers/authController");
const router = express.Router();

router.post("/register", register);
router.post("/verify-otp", verifyOTP);
router.post("/google-login", googleLogin);

module.exports = router;
