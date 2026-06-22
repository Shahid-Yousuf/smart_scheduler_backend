const Appointment = require('../models/appointment.model');

class AppointmentRepository {
  async findById(id, options = {}) {
    return Appointment.findById(id, null, options).populate('slot');
  }

  async findOne(query, options = {}) {
    return Appointment.findOne(query, null, options).populate('slot');
  }

  async findMany(query, options = {}) {
    return Appointment.find(query, null, options)
      .populate('slot')
      .sort({ date: 1, startTime: 1 })
      .exec();
  }

  async create(appointmentData, options = {}) {
    const appointment = new Appointment(appointmentData);
    return appointment.save(options);
  }

  async updateStatus(id, status, options = {}) {
    return Appointment.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true, ...options }
    );
  }

  /**
   * Checks if a user has any active appointments on a given calendar day.
   */
  async findActiveUserAppointmentForDate(userId, date, options = {}) {
    // Normalize date to 00:00:00 UTC
    const targetDate = new Date(date);
    targetDate.setUTCHours(0, 0, 0, 0);

    return Appointment.findOne(
      {
        user: userId,
        date: targetDate,
        status: 'active',
      },
      null,
      options
    );
  }

  /**
   * Finds overlapping active appointments for a user during a specific timeframe.
   * Format of startTime/endTime: "HH:MM" (lexicographical comparison is safe for 24h format).
   */
  async findOverlappingActiveAppointments(userId, date, startTime, endTime, options = {}) {
    const targetDate = new Date(date);
    targetDate.setUTCHours(0, 0, 0, 0);

    return Appointment.find(
      {
        user: userId,
        date: targetDate,
        status: 'active',
        // Mathematical overlap: (StartA < EndB) AND (EndA > StartB)
        startTime: { $lt: endTime },
        endTime: { $gt: startTime },
      },
      null,
      options
    );
  }
}

module.exports = new AppointmentRepository();
