const User = require("../models/User");
const jwt = require("jsonwebtoken");

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

const sendOTP = async (email, otp, purpose = "verification") => {
  // Mock Firebase OTP service
  console.log(`📧 Mock Firebase OTP sent to ${email} for ${purpose}: ${otp}`);

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ success: true, message: "OTP sent successfully" });
    }, 1000);
  });
};

const verifyGoogleToken = async (token) => {
  // Mock Google token verification
  console.log("Mock Google token verification:", token);

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({
        email: "mock@example.com",
        name: "Mock User",
        picture: "https://example.com/avatar.jpg",
        googleId: "mock_google_id_123",
      });
    }, 500);
  });
};

// Unified auth: register or send login OTP
const register = async (email, userData = null) => {
  let user = await User.findOne({ email });
  let isNewUser = false;

  if (!user) {
    // New user - create with OTP
    if (!userData) {
      throw new Error("User data required for new registration");
    }

    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    user = new User({
      ...userData,
      otp: {
        code: otp,
        expiresAt: otpExpires,
      },
      loginType: "email",
    });

    await user.save();
    isNewUser = true;

    // Send verification OTP
    await sendOTP(email, otp, "verification");

    return {
      success: true,
      isNewUser: true,
      message: "User registered. OTP sent for verification.",
      data: {
        userId: user._id,
        email: user.email,
        requiresVerification: true,
      },
    };
  } else {
    // Existing user
    if (!user.isVerified) {
      // User exists but not verified - resend OTP
      const otp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      user.otp = {
        code: otp,
        expiresAt: otpExpires,
      };
      await user.save();

      await sendOTP(email, otp, "verification");

      return {
        success: true,
        isNewUser: false,
        message: "Account not verified. OTP sent for verification.",
        data: {
          userId: user._id,
          email: user.email,
          requiresVerification: true,
        },
      };
    } else {
      // Verified user - send login OTP
      const otp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      user.loginOtp = {
        code: otp,
        expiresAt: otpExpires,
      };
      await user.save();

      await sendOTP(email, otp, "login");

      return {
        success: true,
        isNewUser: false,
        message: "Login OTP sent to your email.",
        data: {
          userId: user._id,
          email: user.email,
          requiresVerification: false,
        },
      };
    }
  }
};

// Verify OTP (works for both registration and login)
const verifyOTP = async (email, otp) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error("User not found");
  }

  // Check registration OTP first
  if (user.otp && user.otp.code === otp) {
    if (user.otp.expiresAt < new Date()) {
      throw new Error("OTP has expired");
    }

    // Mark user as verified and clear OTP
    user.isVerified = true;
    user.otp = undefined;
    await user.save();

    // Generate token for newly verified user
    const token = generateToken(user._id);
    user.isOnline = true;
    await user.save();

    return {
      success: true,
      isNewUser: true,
      message: "Account verified successfully",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          profilePicture: user.profilePicture,
          isOnline: true,
        },
      },
    };
  }

  // Check login OTP
  if (user.loginOtp && user.loginOtp.code === otp) {
    if (user.loginOtp.expiresAt < new Date()) {
      throw new Error("OTP has expired");
    }

    if (!user.isVerified) {
      throw new Error("Please verify your account first");
    }

    // Clear login OTP and update online status
    user.loginOtp = undefined;
    user.isOnline = true;
    await user.save();

    // Generate token
    const token = generateToken(user._id);

    return {
      success: true,
      isNewUser: false,
      message: "Login successful",
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          profilePicture: user.profilePicture,
          isOnline: true,
        },
      },
    };
  }

  throw new Error("Invalid OTP");
};

module.exports = {
  generateOTP,
  generateToken,
  sendOTP,
  verifyGoogleToken,
  register,
  verifyOTP,
};
