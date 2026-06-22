const mongoose = require('mongoose');
const constants = require('../config/constants');
const appointmentRepository = require('../repositories/appointment.repository');
const slotRepository = require('../repositories/slot.repository');
const { ConflictError, NotFoundError, BadRequestError } = require('../utils/customErrors');

class AppointmentService {
  // Get active appointments for user
  async getUserAppointments(userId) {
    return appointmentRepository.findMany({ user: userId, status: 'active' });
  }

  // Book a slot
  async bookAppointment(userId, slotId) {
    const action = async (session) => {
      const slot = await slotRepository.findById(slotId, { session });
      if (!slot) {
        throw new NotFoundError('Appointment slot not found.');
      }

      if (slot.status === 'booked') {
        throw new ConflictError('This slot is already booked.');
      }

      // Check past dates
      const slotStartDateTime = this._combineDateAndTime(slot.date, slot.startTime);
      if (slotStartDateTime <= new Date()) {
        throw new BadRequestError('Cannot book appointment slots in the past.');
      }

      // Check if user has overlaps
      const overlapping = await appointmentRepository.findOverlappingActiveAppointments(
        userId,
        slot.date,
        slot.startTime,
        slot.endTime,
        { session }
      );
      if (overlapping && overlapping.length > 0) {
        throw new ConflictError('You have another overlapping appointment during this time slot.');
      }

      // Check daily appointment limit
      const dailyAppointment = await appointmentRepository.findActiveUserAppointmentForDate(
        userId,
        slot.date,
        { session }
      );
      if (dailyAppointment) {
        throw new ConflictError('You are allowed only one active appointment per calendar day.');
      }

      slot.status = 'booked';
      await slot.save({ session });

      const appointment = await appointmentRepository.create(
        {
          user: userId,
          slot: slotId,
          date: slot.date,
          startTime: slot.startTime,
          endTime: slot.endTime,
          status: 'active',
        },
        { session }
      );

      return appointment;
    };

    return this._runTransactionWithRetry(action);
  }

  // Cancel an appointment
  async cancelAppointment(userId, appointmentId) {
    const action = async (session) => {
      const appointment = await appointmentRepository.findOne(
        { _id: appointmentId, user: userId },
        { session }
      );
      if (!appointment) {
        throw new NotFoundError('Appointment not found or you are not authorized to cancel it.');
      }

      if (appointment.status === 'cancelled') {
        throw new BadRequestError('This appointment has already been cancelled.');
      }

      // Check cancellation buffer
      const slotStartDateTime = this._combineDateAndTime(appointment.date, appointment.startTime);
      const timeDiffMs = slotStartDateTime.getTime() - Date.now();
      const timeDiffHours = timeDiffMs / (1000 * 60 * 60);

      if (timeDiffHours < constants.CANCELLATION_WINDOW_HOURS) {
        throw new BadRequestError(
          `Appointments cannot be cancelled within ${constants.CANCELLATION_WINDOW_HOURS} hours of their start time.`
        );
      }

      // Release slot
      await slotRepository.updateStatus(appointment.slot._id, 'available', { session });

      appointment.status = 'cancelled';
      await appointment.save({ session });

      return appointment;
    };

    return this._runTransactionWithRetry(action);
  }

  // Transaction runner with retries for transient mongo errors (e.g. write conflict)
  async _runTransactionWithRetry(action, maxRetries = 3) {
    if (this._disableTransactions) {
      return action(null);
    }

    let attempt = 0;

    while (attempt < maxRetries) {
      let session;
      try {
        session = await mongoose.startSession();
        session.startTransaction();
      } catch (err) {
        // Fallback if local MongoDB is standalone and doesn't support replica set sessions
        if (
          err.message.includes('replica set') ||
          err.message.includes('Transaction numbers') ||
          err.code === 20
        ) {
          console.warn('[Transaction] Standalone MongoDB detected. Disabling transactions.');
          this._disableTransactions = true;
          return action(null);
        }
        throw err;
      }

      try {
        const result = await action(session);
        await session.commitTransaction();
        return result;
      } catch (error) {
        await session.abortTransaction();

        const isReplicaSetError =
          error.message.includes('replica set') ||
          error.message.includes('Transaction numbers') ||
          error.code === 20;

        if (isReplicaSetError) {
          console.warn('[Transaction] Standalone MongoDB detected. Falling back to non-transaction mode.');
          this._disableTransactions = true;
          return action(null);
        }

        // Retry transient write conflicts
        const isTransient =
          (error.errorLabels && error.errorLabels.includes('TransientTransactionError')) ||
          error.code === 11202 ||
          error.message.includes('WriteConflict');

        if (isTransient && attempt < maxRetries - 1) {
          attempt++;
          console.warn(
            `[Transaction] Transient write conflict encountered (attempt ${attempt}/${maxRetries}). Retrying...`
          );
          await new Promise((resolve) => setTimeout(resolve, attempt * 100));
          continue;
        }

        throw error;
      } finally {
        session.endSession();
      }
    }
  }

  // Helper to parse date object + HH:MM start time
  _combineDateAndTime(dateObj, timeStr) {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const combined = new Date(dateObj);
    combined.setUTCHours(hours, minutes, 0, 0);
    return combined;
  }
}

module.exports = new AppointmentService();
