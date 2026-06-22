const slotService = require('../services/slot.service');
const { successResponse } = require('../utils/responseFormatter');
const asyncWrapper = require('../utils/asyncWrapper');

const getSlots = asyncWrapper(async (req, res) => {
  const result = await slotService.getSlots(req.query);
  res.status(200).json(successResponse(result, 'Slots retrieved successfully.'));
});

module.exports = {
  getSlots,
};
