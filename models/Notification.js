const mongoose = require('mongoose');
const { Schema } = mongoose;

const notificationSchema = new Schema({
  user:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type:     { type: String, enum: ['invitation', 'eventReminder'], required: true },
  activity: { type: Schema.Types.ObjectId, ref: 'Activity' },
  read:     { type: Boolean, default: false },
}, { timestamps: true });

const Notification = mongoose.model('Notification', notificationSchema);
module.exports = Notification;