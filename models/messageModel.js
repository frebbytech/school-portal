const mongoose = require('mongoose');
const db = require('../db/DBConnection');

const MessageSchema = new mongoose.Schema(
  {
    school: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "School",
    },
    session: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: 'Session',
    },
    term: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: 'Term',
    },
    type: String,
    recipient: Object,
    body: Object,
    // true when every channel was ACCEPTED by its provider (not that a phone received it)
    active: {
      type: Boolean,
      default: false,
    },
    // How many recipients each channel was handed to at the last send, e.g. { sms: 12, email: 3 }
    sent: { type: Object, default: undefined },
    // SMS delivery reports: one entry per provider message id, updated when the provider calls
    // us back. Email has none: a mail server only says it accepted the message.
    deliveries: {
      type: [
        {
          _id: false,
          providerId: { type: String, required: true },
          status: { type: String, enum: ["accepted", "delivered", "failed"], default: "accepted" },
          at: Date,
        },
      ],
      default: undefined,
      select: false,
    },
    // Running counts of those reports (kept so a list of messages need not load every entry)
    tally: { type: Object, default: undefined },
    lastSentAt: Date,
    createdBy: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
  }
);

MessageSchema.index({ session: 1 });
MessageSchema.index({ term: 1 });
MessageSchema.index({ school: 1 });
MessageSchema.index({ createdBy: 1 });
MessageSchema.index({ 'deliveries.providerId': 1 }, { sparse: true });
module.exports = db.model('Message', MessageSchema);
