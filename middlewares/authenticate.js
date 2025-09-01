const jwt = require('jsonwebtoken');
const User = require('../models/User');

const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies.AAPtoken;
    if (!token) {
      return res.status(401).json({ message: 'Authentication token missing.' });
    }

    const { userId } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(userId);

    if (!user) {
      return res.status(401).json({ message: 'Invalid or expired token.' });
    }

    req.userId = user._id.toString();
    req.userRole = user.role.toString();
    next();
  } catch (err) {
    console.error('Authentication error:', err);
    res.status(401).json({ message: 'Authentication failed.' });
  }
};

module.exports = authenticate;
