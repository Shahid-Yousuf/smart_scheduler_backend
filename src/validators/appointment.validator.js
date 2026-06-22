const { z } = require('zod');

// Regex to validate MongoDB 24-character hex ObjectIds
const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const bookAppointmentSchema = z.object({
  body: z.object({
    slotId: z
      .string({ required_error: 'Slot ID is required' })
      .regex(objectIdRegex, 'Invalid Slot ID format'),
  }),
});

const cancelAppointmentSchema = z.object({
  params: z.object({
    appointmentId: z
      .string({ required_error: 'Appointment ID is required' })
      .regex(objectIdRegex, 'Invalid Appointment ID format'),
  }),
});

module.exports = {
  bookAppointmentSchema,
  cancelAppointmentSchema,
};
