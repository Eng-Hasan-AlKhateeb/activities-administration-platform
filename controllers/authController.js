const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendEmail = require('../utils/sendEmail');
const crypto = require('crypto');
const User = require('../models/User');

const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Basic input validation
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide all required fields.' });
    }
    // Check if username or email already exists
    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      return res.status(400).json({ message: 'Username already in use.' });
    }
    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      return res.status(400).json({ message: 'Email already in use.' });
    }
    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 12);
    // Create a verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    // Save the user
    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      verificationToken,
      isVerified: false,
    });
    await newUser.save();

    // Send verification email
    const verificationUrl = `${process.env.BASE_URL}${process.env.PORT}/auth/verifyEmail?token=${verificationToken}`;

    await sendEmail({
      to: email,
      subject: 'تأكيد البريد الإلكتروني',
      heading: `أهلًا ${username}!`,
      body: `لتأكيد حسابك على منصة الأنشطة والفعاليات اضغط <a href="${verificationUrl}">هنا</a>`,
    });

    res.status(201).json({ message: 'User registered successfully. Please check your email to verify your account.' });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Something went wrong. Please try again later.' });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).json({ message: 'Invalid or missing token.' });
    }

    const user = await User.findOne({ verificationToken: req.query.token });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'User already verified.' });
    }

    // Mark user as verified
    user.isVerified = true;
    await user.save();

    res.status(200).json({ message: 'Email verified successfully! 🎉' });
    // (Optional) You can redirect them to your frontend here
    // res.redirect('http://your-frontend-url.com/verified-success');
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(400).json({ message: 'Invalid or expired token.' });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  // Basic validation
  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    const user = await User.findOne({ email });

    if (!user || !user.isVerified) {
      return res.status(401).json({ message: 'Invalid credentials or email not verified.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    // Generate JWT
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_LIFETIME || '1d' }
    );

    // Set token in cookie
    res.cookie('AAPtoken', token, {
      httpOnly: true,
      secure:   false,
      sameSite: 'Lax',
      maxAge: 1000 * 60 * 60 * 24, // 1 day
      path:     '/'
    });

    res.status(200).json({ message: 'Login successful.', token: token });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error. Please try again.' });
  }
};

const logout = (req, res) => {
  res.clearCookie('AAPtoken', {
    httpOnly: true,
    sameSite: 'Lax',
  });

  return res.status(200).json({ message: 'Logout successful.' });
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) 
      return res.status(400).json({ message: 'Email is required.' });

    const user = await User.findOne({ email });
    if (!user) 
      return res.status(404).json({ message: 'No account with that email.' });

    // Create a one-time token valid for 1 hour
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken   = resetToken;
    user.resetPasswordExpires = Date.now() + 1000 * 60 * 8;
    await user.save();

    // Send the reset link via email
    const resetUrl = `${process.env.BASE_URL}${process.env.PORT}/auth/reset-password?token=${resetToken}`;
    await sendEmail({
      to: email,
      subject: '🔐 طلب إعادة تعيين كلمة المرور',
      heading: 'إعادة تعيين كلمة المرور',
      body: `لقد تلقينا طلبًا لإعادة تعيين كلمة المرور.<br>
            لإعادة تعيين كلمة المرور اضغط : 
            <a href="${resetUrl}">هنا</a><br>
            (الرابط صالح لمدة خمس دقائق)<br>
            إذا لم تطلب هذا بنفسك، يمكنك تجاهل هذه الرسالة.`,
    });


    res.status(200).json({ message: 'Reset email sent. Check your inbox.' });
  } catch (err) {
    console.error('forgotPassword error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const validateResetToken = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token)
      return res.status(400).json({ message: 'Token is required.' });

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });
    if (!user)
      return res.status(400).json({ message: 'Invalid or expired token.' });

    // Token is good → frontend may now show the "enter new password" form
    res.status(200).json({ message: 'Token valid.' });
  } catch (err) {
    console.error('validateResetToken error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password)
      return res.status(400).json({ message: 'Token and new password required.' });

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });
    if (!user)
      return res.status(400).json({ message: 'Invalid or expired token.' });

    // Hash & save the new password, clear the reset fields
    user.password               = await bcrypt.hash(password, 10);
    user.resetPasswordToken     = undefined;
    user.resetPasswordExpires   = undefined;
    await user.save();

    res.status(200).json({ message: 'Password reset successful. You can now log in.' });
  } catch (err) {
    console.error('resetPassword error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = { register, verifyEmail, login, logout, forgotPassword, validateResetToken, resetPassword };