const User = require('../models/User');

const viewProfile = async (req, res) => {
    try {
      const user = await User
        .findById(req.userId)
        .select('-password -resetPasswordToken -resetPasswordExpires -verificationToken');
        
      if (!user) return res.status(404).json({ message: 'User not found.' });
      return res.status(200).json({ user });
    } catch (err) {
      console.error('⚠️ viewProfile ERROR:', err);
      return res.status(500).json({ message: err.message });
    }
  };

const editProfile = async (req, res) => {
    try {
      const userId = req.userId;
      const { username, profileImageUrl, interests, city } = req.body;
  
      if (interests && interests.length > 4) {
        return res.status(400).json({ message: 'You can select up to 4 interests only.' });
      }
  
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { username, profileImageUrl, interests, city },
        { new: true, runValidators: true }
      ).select('-password -resetPasswordToken -resetPasswordExpires -verificationToken');
  
      res.status(200).json({ user: updatedUser });
    } catch (err) {
      res.status(500).json({ message: 'Failed to update profile.' });
    }
  };
  
  module.exports = { viewProfile, editProfile };