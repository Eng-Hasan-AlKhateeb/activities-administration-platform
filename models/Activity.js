const mongoose = require('mongoose');
const crypto   = require('crypto');
const { Schema } = mongoose;

const commentSubSchema = new Schema({
  author:  { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true }
}, { 
  timestamps: true,
  _id:       true
});

const feedbackSubSchema = new Schema({
  author:     { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rating:    { type: Number, min: 1, max: 5, required: true },
  feedback: { type: String }
}, { 
  timestamps: true,
  _id:       true
});

const activitySchema = new Schema({
  title:       { type: String, required: true },
  description: { type: String },
  location:    { type: String },
  city:    { type: String },
  category:    { type: String, required: true },
  startDate:   { type: Date, required: true },
  endDate:     { type: Date },
  visibility:  { type: String, enum: ['public', 'private'], default: 'public' },
  organizer:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
  inviteLinkToken: { type: String, unique: true },
  maxAttendees:     { type: Number, default: null },
  currentAttendees: { type: Number, default: 0 },
  attendees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  ticketCodes: [{ type: String }],
  viewCount:        { type: Number, default: 0 },
  isPaid:           { type: Boolean, default: false },
  price:            { type: Number, required: function () { return this.isPaid; }, default: 0 },
  comments: [ commentSubSchema ],
  feedbacks: [ feedbackSubSchema ],
  averageRating: { type: Number, default: 0 }
}, { timestamps: true });

activitySchema.pre('save', async function(next) {
  // Only generate on first save, or if it's been explicitly cleared
  if (this.isNew && !this.inviteLinkToken) {
    let token;
    let exists = true;

    // Loop until we find a token that isn’t already in use
    do {
      token = crypto.randomBytes(16).toString('hex');  // 32-character hex
      // Check for existing activity with the same token
      exists = await mongoose.models.Activity.exists({ inviteLinkToken: token });
    } while (exists);

    this.inviteLinkToken = token;
  }
  next();
});

const Activity = mongoose.model('Activity', activitySchema);
module.exports = Activity;