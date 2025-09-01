const Activity = require('../models/Activity');
const User = require('../models/User');
const Ticket   = require('../models/Ticket');
const crypto   = require('crypto');
const containsDisallowedWords = require('../utils/checkForDisallowedWords');
const { createEvent } = require('../utils/googleCalendar');

const createActivity = async (req, res) => {
  try {
    const {
      title,
      description,
      location,
      city,
      category,
      startDate,
      endDate,
      visibility,
      maxAttendees,
      isPaid,
      price
    } = req.body;

    if (containsDisallowedWords(title) || containsDisallowedWords(description)) {
        return res.status(400).json({ message: 'Inappropriate language detected in title or description.' });
    }

    const activity = await Activity.create({
      title,
      description,
      location,
      category,
      city,
      startDate,
      endDate,
      visibility,
      maxAttendees: maxAttendees || null,
      currentAttendees: 0,
      isPaid: !!isPaid,
      price: isPaid ? price : 0,
      organizer: req.userId
    });

    /**
     * new code down
     */
    const user = await User.findById(req.userId);
    if (user.googleTokens) {
      try {
        await createEvent(user.googleTokens, activity);
      } catch (err) {
        console.error('Google Calendar error:', err);
      }
    }
    /**
     * new code above
     */

    res.status(201).json({ activity });
  } catch (err) {
    console.error('createActivity error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getActivityById = async (req, res) => {
  try {
    const activity = await Activity
      .findById(req.params.id)
      .populate('organizer', 'username profileImageUrl')
      .populate('category', 'name');
    if (!activity) return res.status(404).json({ message: 'Activity not found.' });

    activity.viewCount++;
    await activity.save();

    res.status(200).json({ activity });
  } catch (err) {
    console.error('getActivityById error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const updateActivity = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: 'Activity not found.' });
    if (activity.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: 'Forbidden: not owner.' });
    }

    const fieldsToUpdate = [
      'title','description','location','city','category',
      'startDate','endDate','visibility',
      'maxAttendees','isPaid','price'
    ];

    const {
        title,
        description
    } = req.body;
    if(title){
        if (containsDisallowedWords(title)) {
                return res.status(400).json({ message: 'Inappropriate language detected in title.' });
        }
    }
    if(description){
        if (containsDisallowedWords(description)) {
                return res.status(400).json({ message: 'Inappropriate language detected in  description.' });
        }
    }

    fieldsToUpdate.forEach(field => {
      if (req.body[field] !== undefined) {
        activity[field] = req.body[field];
      }
    });

    await activity.save();
    res.status(200).json({ activity });
  } catch (err) {
    console.error('updateActivity error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const deleteActivity = async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);
    if (!activity) return res.status(404).json({ message: 'Activity not found.' });
    if (activity.organizer.toString() !== req.userId) {
      return res.status(403).json({ message: 'Forbidden: not owner.' });
    }

    await activity.deleteOne();
    res.status(200).json({ message: 'Activity deleted.' });
  } catch (err) {
    console.error('deleteActivity error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

const getFeed = async (req, res) => {
    try {
      const user = await User
        .findById(req.userId)
        .select('interests city')
      if (!user) return res.status(404).json({ message: 'User not found.' });
  
      // const userInterests = user.interests.map(i => i._id);
      const userInterests = user.interests;
      const userLocation  = user.city;
      const now = new Date();
      const filter = {
        visibility: 'public',
        category: { $in: userInterests },
        startDate: { $gte: now }
      };
      if (userLocation) filter.city = userLocation;
  
      const activities = await Activity
        .find(filter)
        .sort({ startDate: 1 })
        .populate('organizer', 'username profileImageUrl')
  
      res.status(200).json({ activities });
    } catch (err) {
      console.error('getFeed error:', err);
      res.status(500).json({ message: 'Server error.' });
    }
  };

  const searchActivities = async (req, res) => {
    try {
      const { category, city, time } = req.query;
      const filter = {};
  
      if (category) {
        filter.category = { $regex: category, $options: 'i' };
      }
  
      if (city) {
        filter.city = { $regex: city, $options: 'i' };
      }
  
      const now = new Date();
  
      if (time === 'upcoming') {
        filter.startDate = { $gt: now };
      } else if (time === 'past') {
        filter.endDate = { $lt: now };
      }
  
      const activities = await Activity.find(filter).sort({ startDate: 1 });
      res.status(200).json({ activities });
    } catch (err) {
      console.error('Search error:', err);
      res.status(500).json({ message: 'Server error during search.' });
    }
  };

const joinActivity = async (req, res) => {
  try {
    const userId     = req.userId;
    const activityId = req.params.id;
    const { inviteLinkToken } = req.body;
    const now = new Date();

    const activity = await Activity.findById(activityId);
    if (!activity)
      return res.status(404).json({ message: 'Activity not found.' });

    if (activity.organizer.toString() === userId) {
      return res.status(400).json({ message: `Organizer can't join their own activities.` });
    }

    if (activity.startDate < now) {
      return res.status(400).json({ message: 'Cannot join past activities.' });
    }

    if ((activity.attendees || []).includes(userId.toString())) {
      return res.status(400).json({ message: 'Already joined.' });
    }

    if (activity.visibility === 'private') {
      if (!inviteLinkToken || inviteLinkToken !== activity.inviteLinkToken) {
        return res.status(403).json({ message: 'Invalid invitation token.' });
      }
    }

    if (
      activity.maxAttendees !== null &&
      activity.currentAttendees >= activity.maxAttendees
    ) {
      return res.status(400).json({ message: 'Activity is full.' });
    }
    
    if (activity.isPaid) {
      // look up a paid ticket
      const ticket = await Ticket.findOne({
        activity: activityId,
        purchaser: userId,
        paymentStatus: 'paid'
      });
      if (!ticket) {
        // Signal client to initiate payment
        return res.status(402).json({
          message: 'Payment required to join this activity.',
          paymentRequired: true,
          amount: activity.price,
        });
      }
    }

    let ticketCode = "none";
    do {
        ticketCode = crypto.randomBytes(8).toString('hex');
        exists = activity.ticketCodes.includes(ticketCode);
    } while (exists);
    const ticket = await Ticket.create({
      activity:      activityId,
      purchaser:     userId,
      paymentStatus: 'paid',
      purchaseDate:  new Date(),
      ticketCode:    ticketCode
    });

    activity.attendees = activity.attendees || [];
    activity.attendees.push(userId);
    activity.currentAttendees += 1;
    activity.ticketCodes.push(ticket.ticketCode);
    await activity.save();

    /**
     * new code down
     */
    const user = await User.findById(req.userId);
    if (user.googleTokens) {
      try {
        await createEvent(user.googleTokens, activity);
      } catch (err) {
        console.error('Google Calendar error:', err);
      }
    }
    /**
     * new code above
     */

    res.status(200).json({
      message: 'Successfully joined. DO NOT LOSE THE TICKET CODE',
      ticket: {
        id:            ticket._id,
        ticketCode:    ticket.ticketCode,
      }
    });    
  } catch (err) {
    console.error('joinActivity error:', err);
    return res.status(500).json({ message: 'Server error.' });
  }
};

const addComment = async (req, res) => {
  const { id: activityId } = req.params;
  const userId = req.userId;
  const { content } = req.body;

  if (!content) {
    return res.status(400).json({ message: 'Content is required.' });
  }

  const activity = await Activity.findById(activityId);
  if (!activity) {
    return res.status(404).json({ message: 'Activity not found.' });
  }

  // Push the subdocument
  activity.comments.push({ author: userId, content });
  await activity.save();

  // Return the newly added comment (the last one in the array)
  const newComment = activity.comments[activity.comments.length - 1];
  res.status(201).json({ comment: newComment });
};

const deleteComment = async (req, res) => {
  const { id: activityId, commentId } = req.params;
  const userId = req.userId;

  try {
    const activity = await Activity.findById(activityId);

    if (!activity) {
      return res.status(404).json({ message: 'Activity not found.' });
    }

    // Find the comment inside the embedded array
    const comment = activity.comments.id(commentId);

    if (!comment) {
      return res.status(404).json({ message: 'Comment not found.' });
    }

    // Authorization check: allow only the author or organizer to delete
    if (
      comment.author.toString() !== userId ||
      activity.organizer.toString() !== userId
    ) {
      return res.status(403).json({ message: 'Not authorized to delete this comment.' });
    }

    // Remove the comment
    comment.deleteOne();
    await activity.save();

    res.status(200).json({ message: 'Comment deleted successfully.' });

  } catch (err) {
    console.error('Error deleting comment:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

const submitFeedback = async (req, res) => {
  try {
    const { id: activityId } = req.params;
    const userId = req.userId;
    const { rating, feedback } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    const activity = await Activity.findById(activityId);
    if (!activity) return res.status(404).json({ message: 'Activity not found.' });

    // Check if user already left feedback
    const existing = activity.feedbacks.find(fb => fb.author.toString() === userId);

    if (existing) {
      existing.rating = rating || existing.rating;
      existing.feedback = feedback || existing.feedback;
    } else {
      activity.feedbacks.push({ author: userId, rating, feedback });
    }

    const total = activity.feedbacks.length;
    const sum = activity.feedbacks.reduce((acc, fb) => acc + fb.rating, 0);
    activity.averageRating = total ? sum / total : 0;

    await activity.save();
    res.status(200).json({ message: 'Feedback submitted.', feedbacks: activity.feedbacks });

  } catch (err) {
    console.error('submitFeedback error:', err);
    res.status(500).json({ message: 'Server error.' });
  }
};

module.exports = {
  createActivity,
  getActivityById,
  updateActivity,
  deleteActivity,
  getFeed,
  searchActivities,
  joinActivity,
  addComment,
  deleteComment,
  submitFeedback
};
