const appointmentService = require('../services/appointment.service');
const { successResponse } = require('../utils/responseFormatter');
const asyncWrapper = require('../utils/asyncWrapper');

const getUserAppointments = asyncWrapper(async (req, res) => {
  const appointments = await appointmentService.getUserAppointments(req.user.id);
  res.status(200).json(successResponse(appointments, 'User appointments retrieved successfully.'));
});

const bookAppointment = asyncWrapper(async (req, res) => {
  const appointment = await appointmentService.bookAppointment(req.user.id, req.body.slotId);
  res.status(201).json(successResponse(appointment, 'Appointment booked successfully.'));
});

const cancelAppointment = asyncWrapper(async (req, res) => {
  const appointment = await appointmentService.cancelAppointment(req.user.id, req.params.appointmentId);
  res.status(200).json(successResponse(appointment, 'Appointment cancelled successfully.'));
});

module.exports = {
  getUserAppointments,
  bookAppointment,
  cancelAppointment,
};
