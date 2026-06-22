const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Slot = require('../models/slot.model');
const Appointment = require('../models/appointment.model');

const generateSlots = async () => {
  try {
    console.log('[Seed] Initializing slot generation script...');
    await connectDB();

    // Clean up existing data to prevent duplicate index errors on restart
    console.log('[Seed] Cleaning up existing slots and appointments...');
    await Appointment.deleteMany({});
    await Slot.deleteMany({});

    const slotsToInsert = [];
    const workingHours = [
      { start: '09:00', end: '10:00' },
      { start: '10:00', end: '11:00' },
      { start: '11:00', end: '12:00' },
      // 12:00 - 13:00 is lunch break
      { start: '13:00', end: '14:00' },
      { start: '14:00', end: '15:00' },
      { start: '15:00', end: '16:00' },
      { start: '16:00', end: '17:00' },
    ];

    // Generate slots for the next 7 calendar days, starting from today
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const currentDate = new Date();
      currentDate.setUTCDate(currentDate.getUTCDate() + dayOffset);
      // Normalize date to 00:00:00 UTC to represent calendar day
      currentDate.setUTCHours(0, 0, 0, 0);

      for (const timeBlock of workingHours) {
        slotsToInsert.push({
          date: currentDate,
          startTime: timeBlock.start,
          endTime: timeBlock.end,
          status: 'available',
        });
      }
    }

    console.log(`[Seed] Inserting ${slotsToInsert.length} mock slots into database...`);
    const createdSlots = await Slot.insertMany(slotsToInsert);
    console.log(`[Seed] Seeded ${createdSlots.length} slots successfully!`);

    await mongoose.connection.close();
    console.log('[Seed] Database connection closed.');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Seeding failed with error:', error);
    process.exit(1);
  }
};

generateSlots();
