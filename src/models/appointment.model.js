const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    slot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Slot',
      required: [true, 'Slot ID is required'],
    },
    // Normalized calendar date to enforce daily limit
    date: {
      type: Date,
      required: [true, 'Appointment calendar date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
    },
    status: {
      type: String,
      enum: ['active', 'cancelled'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent slot double-booking
appointmentSchema.index(
  { slot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
  }
);

// Enforce limit of 1 active booking per user per day
appointmentSchema.index(
  { user: 1, date: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'active' },
  }
);

module.exports = mongoose.model('Appointment', appointmentSchema);
