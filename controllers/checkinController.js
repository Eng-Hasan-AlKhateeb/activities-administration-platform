// controllers/checkinController.js
const Activity = require('../models/Activity');
const Ticket   = require('../models/Ticket');

const checkIn = async (req, res) => {
  try {
    const userId     = req.userId;            // from authenticate middleware
    const activityId = req.params.id;
    const { ticketCode } = req.body;          // code presented by the user

    const activity = await Activity.findById(activityId);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found.' });
    }
    if (activity.organizer.toString() !== userId) {
      return res.status(403).json({ message: 'Forbidden: not owner.' });
    }

    if (!activity.ticketCodes.includes(ticketCode)) {
      return res.status(403).json({ message: 'Invalid or expired ticket code.' });
    }

    const ticket = await Ticket.findOne({ activity: activityId, ticketCode });
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }

    if (ticket.paymentStatus !== 'paid') {
      return res.status(403).json({ message: 'Unpaid ticket cannot be checked in.' });
    }

    if (ticket.checkedIn) {
      return res.status(400).json({ message: 'Ticket already checked in.' });
    }

    ticket.checkedIn   = true;
    ticket.checkInDate = new Date();
    await ticket.save();

    res.status(200).json({ message: 'Check-in successful. Welcome!' });
  } catch (err) {
    console.error('checkIn error:', err);
    res.status(500).json({ message: 'Server error during check-in.' });
  }
};

module.exports = { checkIn }