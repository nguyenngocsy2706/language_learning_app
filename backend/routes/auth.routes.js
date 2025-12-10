// routes/auth.routes.js
const express = require('express');
const router = express.Router();
const {
  register,
  login,
  googleAuth,
  appleAuth,
  refreshToken
} = require('../api/controllers/auth.controller');
const { registerValidation, loginValidation, validate, refreshTokenValidation } = require('../middleware/validator');

router.post('/register', registerValidation, validate, register);
router.post('/login', loginValidation, validate, login);
router.post('/google', googleAuth);
router.post('/apple', appleAuth);
router.post('/refresh', refreshTokenValidation, validate, refreshToken);
// Logout (revoke refresh token)
router.post('/logout', refreshTokenValidation, validate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const crypto = require('crypto');
    const hashed = crypto.createHash('sha256').update(refreshToken).digest('hex');
    const user = await require('../models/User').findOne({ 'refreshTokens.token': hashed });
    if (!user) return res.json({ success: true });
    user.refreshTokens = user.refreshTokens.filter(rt => rt.token !== hashed);
    await user.save();
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});
// forgot/reset password
const { forgotPasswordValidation, resetPasswordValidation } = require('../middleware/validator');
const { forgotPassword, resetPassword } = require('../api/controllers/auth.controller');

router.post('/forgot', forgotPasswordValidation, validate, forgotPassword);
router.post('/reset', resetPasswordValidation, validate, resetPassword);

module.exports = router;