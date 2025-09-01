console.log('🔁 authRoutes is mounted');

const jwt = require('jsonwebtoken');
const express = require('express');
const User = require('../models/User');
const authenticate = require('../middlewares/authenticate');
const router = express.Router();
const  { register, verifyEmail, login, logout, forgotPassword, validateResetToken, resetPassword } = require('../controllers/authController')
const { oAuth2Client } = require('../utils/googleCalendar');
const SCOPES = ['https://www.googleapis.com/auth/calendar.events'];

router.post('/signup', register);
router.get('/verifyEmail', verifyEmail)
router.post('/login', login);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.get('/reset-password',  validateResetToken);
router.post('/reset-password', resetPassword);

router.get('/google', authenticate, (req, res) => {
  console.log('🔁 GET /google hit, req.userId =', req.userId);
  // Sign a short‐lived state token containing the userId
  const state = jwt.sign(
    { userId: req.userId },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }        // just for this OAuth round‐trip
  );

  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
    prompt: 'consent',
    state
  });

  res.redirect(authUrl);
});


router.get('/google/callback', async (req, res) => {
  const { code, state } = req.query;
  console.log('🔁 GET /google/callback hit, req.userId =', req.userId);

  // 1️⃣ Verify the `state` JWT
  let payload;
  try {
    payload = jwt.verify(state, process.env.JWT_SECRET);
  } catch (err) {
    console.error('Invalid OAuth state:', err);
    return res.status(400).send('Invalid state');
  }

  try {
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);

    await User.findByIdAndUpdate(payload.userId, {
      googleTokens: tokens
    });

    return res.send('Google Calendar connected successfully!');
  } catch (err) {
    console.error('Google OAuth error:', err);
    return res.status(500).send('Authentication failed');
  }
});


module.exports = router;