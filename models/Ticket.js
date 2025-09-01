const mongoose = require('mongoose');
const { Schema } = mongoose;

const ticketSchema = new Schema({
    activity:      { type: Schema.Types.ObjectId, ref: 'Activity', required: true },
    purchaser:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    purchaseDate:  { type: Date, default: Date.now },
    ticketCode:    { type: String, unique: true },
    checkedIn:     { type: Boolean, default: false },
    checkInDate:   { type: Date }
  }, { timestamps: true });

const Ticket = mongoose.model('Ticket', ticketSchema);
module.exports = Ticket;