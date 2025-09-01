const mongoose = require('mongoose');
const { Schema } = mongoose;

const invitationSchema = new Schema({
    activity:     { type: Schema.Types.ObjectId, ref: 'Activity', required: true },
    inviter:      { type: Schema.Types.ObjectId, ref: 'User', required: true },
    inviteeEmail: { type: String, required: true },
    inviteToken:  { type: String, required: true, unique: true },
    status:       { type: String, enum: ['pending', 'accepted', 'declined'], default: 'pending' },
    sentAt:       { type: Date },
    respondedAt:  { type: Date },
  }, { timestamps: true });

const Invitation = mongoose.model('Invitation', invitationSchema);
module.exports = Invitation;