// controllers/ticketController.js
const Activity = require('../models/Activity');
const Ticket   = require('../models/Ticket');
const crypto   = require('crypto');

const purchaseTicket = async (req, res) => {
  try {
    const userId     = req.userId;
    const activityId = req.params.id;

    const activity = await Activity.findById(activityId);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found.' });
    }

    if (!activity.isPaid) {
      return res.status(400).json({ message: 'This activity is free; no payment needed.' });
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
    if (!activity.attendees.includes(userId.toString())) {
      activity.attendees.push(userId);
      activity.ticketCodes.push(ticket.ticketCode);
      activity.currentAttendees += 1;
      await activity.save();
    }

    res.status(201).json({
      message: 'Payment accepted and ticket issued. DO NOT LOSE THE TICKET CODE',
      ticket: {
        id:            ticket._id,
        ticketCode:    ticket.ticketCode,
      }
    });
  } catch (err) {
    console.error('purchaseTicket error:', err);
    res.status(500).json({ message: 'Server error during payment.' });
  }
};

module.exports = { purchaseTicket };
  