const express = require('express');
const appointmentController = require('../controllers/appointment.controller');
const validate = require('../middlewares/validate');
const { protect } = require('../middlewares/auth.middleware');
const { bookAppointmentSchema, cancelAppointmentSchema } = require('../validators/appointment.validator');

const router = express.Router();

// All appointment routes are protected by the JWT auth guard
router.use(protect);

router.get('/my', appointmentController.getUserAppointments);
router.post('/book', validate(bookAppointmentSchema), appointmentController.bookAppointment);
router.post('/cancel/:appointmentId', validate(cancelAppointmentSchema), appointmentController.cancelAppointment);

module.exports = router;
