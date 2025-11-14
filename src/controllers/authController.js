const User = require("../models/User");
const AuthService = require("../services/authService");
const {
  registerValidation,
  otpValidation,
  googleLoginValidation,
} = require("../validators/auth");

// Unified login/register endpoint
const register = async (req, res) => {
  try {
    const { error } = registerValidation.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { email, name, phone, gender, DOB, travelInterests, location } =
      req.body;

    // Prepare user data for new registration
    const userData =
      name && phone && gender && DOB
        ? {
            name,
            email,
            phone,
            gender,
            DOB,
            travelInterests: travelInterests || [],
            location: location || null,
          }
        : null;

    const result = await AuthService.register(email, userData);

    res.json({
      success: result.success,
      message: result.message,
      data: {
        ...result.data,
        isNewUser: result.isNewUser,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
      error: error.message,
    });
  }
};

// Unified OTP verification (works for both registration and login)
const verifyOTP = async (req, res) => {
  try {
    const { error } = otpValidation.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { email, otp } = req.body;

    const result = await AuthService.verifyOTP(email, otp);

    res.json({
      success: result.success,
      message: result.message,
      data: {
        ...result.data,
        isNewUser: result.isNewUser,
      },
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
      error: error.message,
    });
  }
};

const googleLogin = async (req, res) => {
  try {
    const { error } = googleLoginValidation.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const { token } = req.body;

    // Verify Google token
    const googleUser = await AuthService.verifyGoogleToken(token);

    // Find or create user
    let user = await User.findOne({
      $or: [{ email: googleUser.email }, { googleId: googleUser.googleId }],
    });

    const isNewUser = !user;

    if (!user) {
      user = new User({
        name: googleUser.name,
        email: googleUser.email,
        phone: "0000000000", // Default phone
        gender: "other", // Default gender
        DOB: new Date("1990-01-01"), // Default DOB
        isVerified: true,
        profilePicture: googleUser.picture,
        googleId: googleUser.googleId,
        loginType: "google",
      });
      await user.save();
    } else {
      // Update Google ID if not set
      if (!user.googleId) {
        user.googleId = googleUser.googleId;
        user.loginType = "google";
        await user.save();
      }
    }

    if (!user.isVerified) {
      user.isVerified = true;
      await user.save();
    }

    // Update online status
    user.isOnline = true;
    await user.save();

    const jwtToken = AuthService.generateToken(user._id);

    res.json({
      success: true,
      message: `Google login successful - ${
        isNewUser ? "New account created" : "Welcome back"
      }`,
      data: {
        token: jwtToken,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          profilePicture: user.profilePicture,
          isOnline: user.isOnline,
        },
        isNewUser,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Google login failed",
      error: error.message,
    });
  }
};

const logout = async (req, res) => {
  try {
    // Update user offline status
    await User.findByIdAndUpdate(req.user._id, {
      isOnline: false,
    });

    res.json({
      success: true,
      message: "Logout successful",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Logout failed",
      error: error.message,
    });
  }
};

module.exports = {
  register,
  verifyOTP,
  googleLogin,
  logout,
};
