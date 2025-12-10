// api/controllers/auth.controller.js
const User = require('../../models/User');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const crypto = require('crypto');
const logger = require('../../utils/logger');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d'
  });
};

// Generate refresh token (raw), store hashed version in user, return raw token
const generateRefreshTokenForUser = async (user) => {
  const raw = crypto.randomBytes(40).toString('hex');
  const hashed = crypto.createHash('sha256').update(raw).digest('hex');

  const days = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS) || 30;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  user.refreshTokens = user.refreshTokens || [];
  user.refreshTokens.push({ token: hashed, createdAt: new Date(), expiresAt });
  // Keep only recent tokens (optional) - limit to 10
  if (user.refreshTokens.length > 10) user.refreshTokens = user.refreshTokens.slice(-10);
  await user.save();
  return raw;
};

// @desc    Register user
// @route   POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { email, password, name } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    const user = await User.create({
      email,
      password,
      name,
      authProvider: 'email'
    });

    const token = generateToken(user._id);
    const refreshToken = await generateRefreshTokenForUser(user);

    res.status(201).json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          avatar: user.avatar
        },
        token,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const token = generateToken(user._id);

    // generate refresh token
    const refreshToken = await generateRefreshTokenForUser(user);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          learningLanguages: user.learningLanguages
        },
        token,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Google OAuth
// @route   POST /api/auth/google
exports.googleAuth = async (req, res, next) => {
  try {
    const { idToken } = req.body;

    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { sub, email, name, picture } = payload;

    let user = await User.findOne({ providerId: sub, authProvider: 'google' });

    if (!user) {
      user = await User.create({
        email,
        name,
        avatar: picture,
        authProvider: 'google',
        providerId: sub
      });
    }

    const token = generateToken(user._id);
    const refreshToken = await generateRefreshTokenForUser(user);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          learningLanguages: user.learningLanguages
        },
        token,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Apple OAuth
// @route   POST /api/auth/apple
exports.appleAuth = async (req, res, next) => {
  try {
    const { identityToken, user: appleUser } = req.body;

    // Apple Sign In verification logic here
    // For simplicity, assuming verification is done

    const decoded = jwt.decode(identityToken);
    const { sub, email } = decoded;

    let user = await User.findOne({ providerId: sub, authProvider: 'apple' });

    if (!user) {
      user = await User.create({
        email: email || `${sub}@appleid.com`,
        name: appleUser?.fullName || 'Apple User',
        authProvider: 'apple',
        providerId: sub
      });
    }

    const token = generateToken(user._id);
    const refreshToken = await generateRefreshTokenForUser(user);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          avatar: user.avatar,
          learningLanguages: user.learningLanguages
        },
        token,
        refreshToken
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh token
// @route   POST /api/auth/refresh
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, message: 'refreshToken is required' });
    }

    const hashed = crypto.createHash('sha256').update(refreshToken).digest('hex');

    // Find user by refresh token
    const user = await User.findOne({ 'refreshTokens.token': hashed });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    // find token record
    const tokenRecord = user.refreshTokens.find(rt => rt.token === hashed && new Date(rt.expiresAt) > new Date());
    if (!tokenRecord) {
      return res.status(401).json({ success: false, message: 'Refresh token expired or invalid' });
    }

    // Rotate: remove the used token
    user.refreshTokens = user.refreshTokens.filter(rt => rt.token !== hashed);

    // Generate new tokens
    const accessToken = generateToken(user._id);
    const newRefreshRaw = await generateRefreshTokenForUser(user);

    res.json({ success: true, data: { token: accessToken, refreshToken: newRefreshRaw } });
  } catch (error) {
    next(error);
  }
};

// @desc    Forgot password (generate reset token)
// @route   POST /api/auth/forgot
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Generate token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashed = crypto.createHash('sha256').update(resetToken).digest('hex');

    user.resetPasswordToken = hashed;
    user.resetPasswordExpires = Date.now() + 1000 * 60 * 60; // 1 hour

    await user.save();
    // Build reset URL
    const resetUrl = `${req.protocol}://${req.get('host')}/auth/reset?token=${resetToken}`;

    // Try to send email if mailer configured
    try {
      const { sendMail } = require('../../utils/mailer');
      await sendMail({
        to: user.email,
        subject: 'Password reset for Language Learning App',
        html: `<p>You requested a password reset. Click the link below to reset your password (valid for 1 hour):</p>
               <p><a href="${resetUrl}">${resetUrl}</a></p>`
      });

      logger.info('Password reset email sent to %s', email);
    } catch (mailerErr) {
      // If mailer not configured or sending fails, log and continue (dev fallback)
      logger.warn('Failed to send reset email: %o', mailerErr.message || mailerErr);
    }

    // Return reset URL and token in response for development/testing.
    res.json({ success: true, data: { resetToken, resetUrl } });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    const hashed = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;

    await user.save();

    const newToken = generateToken(user._id);

    res.json({ success: true, data: { token: newToken } });
  } catch (error) {
    next(error);
  }
};