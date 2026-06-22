// Force test database URI before booting database connection
process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/smart-scheduler-test';
process.env.NODE_ENV = 'test';

const mongoose = require('mongoose');
const User = require('../models/user.model');
const Slot = require('../models/slot.model');
const Appointment = require('../models/appointment.model');
const appointmentService = require('../services/appointment.service');
const authService = require('../services/auth.service');

describe('Appointment Service Tests', () => {
  let dbConnection;
  let testUser;
  let futureSlot;
  let pastSlot;

  beforeAll(async () => {
    // Connect to test database
    dbConnection = await mongoose.connect(process.env.MONGODB_URI);
  });

  afterAll(async () => {
    // Cleanup and close connection
    await mongoose.connection.db.dropDatabase();
    await mongoose.connection.close();
  });

  beforeEach(async () => {
    // Clear collections
    await User.deleteMany({});
    await Slot.deleteMany({});
    await Appointment.deleteMany({});

    // Create test user
    const regResult = await authService.register({
      email: 'tester@example.com',
      password: 'password123',
      firstName: 'Test',
      lastName: 'User',
    });
    testUser = regResult.user;

    // Create future slot (tomorrow, 10:00 - 11:00 AM UTC)
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    tomorrow.setUTCHours(0, 0, 0, 0);

    futureSlot = await Slot.create({
      date: tomorrow,
      startTime: '10:00',
      endTime: '11:00',
      status: 'available',
    });

    // Create past slot (yesterday, 10:00 - 11:00 AM UTC)
    const yesterday = new Date();
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    yesterday.setUTCHours(0, 0, 0, 0);

    pastSlot = await Slot.create({
      date: yesterday,
      startTime: '10:00',
      endTime: '11:00',
      status: 'available',
    });
  });

  describe('Booking Appointments', () => {
    test('Should successfully book a valid future slot', async () => {
      const appointment = await appointmentService.bookAppointment(testUser.id, futureSlot._id);
      expect(appointment).toBeDefined();
      expect(appointment.status).toBe('active');
      expect(appointment.startTime).toBe('10:00');

      // Verify slot status was updated
      const updatedSlot = await Slot.findById(futureSlot._id);
      expect(updatedSlot.status).toBe('booked');
    });

    test('Should fail to book a slot that is in the past', async () => {
      await expect(
        appointmentService.bookAppointment(testUser.id, pastSlot._id)
      ).rejects.toThrow('Cannot book appointment slots in the past.');
    });

    test('Should fail if booking the same slot twice (double booking protection)', async () => {
      // Create another user
      const regResult = await authService.register({
        email: 'tester2@example.com',
        password: 'password123',
        firstName: 'Test2',
        lastName: 'User2',
      });
      const secondUser = regResult.user;

      // Book first
      await appointmentService.bookAppointment(testUser.id, futureSlot._id);

      // Book second on same slot
      await expect(
        appointmentService.bookAppointment(secondUser.id, futureSlot._id)
      ).rejects.toThrow('This slot is already booked.');
    });

    test('Should fail if booking more than one appointment on the same calendar day', async () => {
      const tomorrow = new Date();
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      tomorrow.setUTCHours(0, 0, 0, 0);

      // Create a second slot on the same day
      const secondSlotTomorrow = await Slot.create({
        date: tomorrow,
        startTime: '14:00',
        endTime: '15:00',
        status: 'available',
      });

      // Book first appointment
      await appointmentService.bookAppointment(testUser.id, futureSlot._id);

      // Book second appointment on same day
      await expect(
        appointmentService.bookAppointment(testUser.id, secondSlotTomorrow._id)
      ).rejects.toThrow('You are allowed only one active appointment per calendar day.');
    });

    test('Should fail if booking overlapping slots', async () => {
      const tomorrow = new Date();
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      tomorrow.setUTCHours(0, 0, 0, 0);

      // Book first slot
      await appointmentService.bookAppointment(testUser.id, futureSlot._id);

      // Create a slot that overlaps with 10:00 - 11:00 on that day (e.g. 10:30 - 11:30)
      const overlappingSlot = await Slot.create({
        date: tomorrow,
        startTime: '10:30',
        endTime: '11:30',
        status: 'available',
      });

      // Book overlapping slot
      await expect(
        appointmentService.bookAppointment(testUser.id, overlappingSlot._id)
      ).rejects.toThrow('You have another overlapping appointment during this time slot.');
    });
  });

  describe('Cancelling Appointments', () => {
    test('Should successfully cancel a booked slot outside the 2-hour window', async () => {
      const appointment = await appointmentService.bookAppointment(testUser.id, futureSlot._id);
      
      const cancelledApp = await appointmentService.cancelAppointment(testUser.id, appointment._id);
      expect(cancelledApp.status).toBe('cancelled');

      // Verify slot was released
      const updatedSlot = await Slot.findById(futureSlot._id);
      expect(updatedSlot.status).toBe('available');
    });

    test('Should fail to cancel a booked slot inside the 2-hour cancellation window', async () => {
      // Create a slot starting in 1 hour
      const nearFuture = new Date();
      // Add 1 hour in MS
      const dateInOneHour = new Date(Date.now() + 1 * 60 * 60 * 1000);
      const calendarDay = new Date(dateInOneHour);
      calendarDay.setUTCHours(0, 0, 0, 0);

      const hoursStr = String(dateInOneHour.getUTCHours()).padStart(2, '0');
      const minutesStr = String(dateInOneHour.getUTCMinutes()).padStart(2, '0');

      const urgentSlot = await Slot.create({
        date: calendarDay,
        startTime: `${hoursStr}:${minutesStr}`,
        endTime: `${hoursStr}:${minutesStr}`, // dummy 0-length slot for window testing
        status: 'available',
      });

      // Book slot
      const appointment = await appointmentService.bookAppointment(testUser.id, urgentSlot._id);

      // Attempt to cancel
      await expect(
        appointmentService.cancelAppointment(testUser.id, appointment._id)
      ).rejects.toThrow(/Appointments cannot be cancelled within/);
    });
  });
});
