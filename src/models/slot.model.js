const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema(
  {
    date: {
      type: Date,
      required: [true, 'Slot date is required'],
      index: true, // Optimized for filtering slots by date range
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required (HH:MM format)'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required (HH:MM format)'],
    },
    status: {
      type: String,
      enum: ['available', 'booked'],
      default: 'available',
      index: true, // Index status for fast filtering of available slots
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to support fast queries filtering by date and sorting by start time
slotSchema.index({ date: 1, startTime: 1 });

module.exports = mongoose.model('Slot', slotSchema);
