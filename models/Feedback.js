const mongoose = require('mongoose');
const { Schema } = mongoose;

const feedbackSchema = new Schema({
    activity: { type: Schema.Types.ObjectId, ref: 'Activity', required: true },
    author:   { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating:   { type: Number, required: true, min: 1, max: 5 },
    content:  { type: String },
  }, { timestamps: true });
  
const Feedback = mongoose.model('Feedback', feedbackSchema);
module.exports = Feedback;