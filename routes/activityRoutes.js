const express = require('express');
const router  = express.Router();
const authenticate = require('../middlewares/authenticate');
const { purchaseTicket } = require('../controllers/ticketController');
const { checkIn }      = require('../controllers/checkinController');
const { createActivity, getFeed, getActivityById, updateActivity, deleteActivity, searchActivities, joinActivity, addComment, deleteComment, submitFeedback } = require('../controllers/activityController');

router.post('/',    authenticate, createActivity);
router.get('/feed', authenticate, getFeed);
router.get('/search', searchActivities);
router.get('/:id',  getActivityById);
router.put('/:id',  authenticate, updateActivity);
router.delete('/:id', authenticate, deleteActivity);
router.post('/:id/check-in', authenticate, checkIn);
router.post('/:id/join', authenticate, joinActivity);
router.post('/:id/tickets', authenticate, purchaseTicket);
router.post('/:id/feedback', authenticate, submitFeedback);
router.post('/:id/comments', authenticate, addComment);
router.delete('/:id/comments/:commentId', authenticate, deleteComment);


module.exports = router;