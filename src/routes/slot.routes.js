const express = require('express');
const slotController = require('../controllers/slot.controller');
const validate = require('../middlewares/validate');
const { protect } = require('../middlewares/auth.middleware');
const { getSlotsSchema } = require('../validators/slot.validator');

const router = express.Router();

// Fetching slots requires user authentication and page/filter validation
router.get('/', protect, validate(getSlotsSchema), slotController.getSlots);

module.exports = router;
