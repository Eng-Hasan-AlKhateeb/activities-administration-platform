const express = require('express');
const router = express.Router();

const {
  viewAllUsers,
  searchUserByUsername,
  showActivitiesStatistics,
  deleteActivity,
  deleteUserAccount,
  viewActivities
} = require('../controllers/adminController');

const authenticate = require('../middlewares/authenticate');
const isAdmin = require('../middlewares/isAdmin');

// Apply authenticate + isAdmin to all routes
router.use(authenticate, isAdmin);

// View all users
router.get('/users', viewAllUsers);

// Search users by username
router.get('/users/search', searchUserByUsername);

// Get activity statistics
router.get('/activities/statistics', showActivitiesStatistics);

// Delete an activity by ID
router.delete('/activities/:id', deleteActivity);

// Delete a user account by ID and notify via email
router.delete('/users/:id', deleteUserAccount);

// View activities with pagination (default 20 per page)
router.get('/activities', viewActivities);

module.exports = router;
