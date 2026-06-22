const Slot = require('../models/slot.model');

class SlotRepository {
  async findById(id, options = {}) {
    return Slot.findById(id, null, options);
  }

  async findOne(query, options = {}) {
    return Slot.findOne(query, null, options);
  }

  async findPaginated(query, { page = 1, limit = 10 } = {}, options = {}) {
    const skip = (page - 1) * limit;
    
    // Execute count and find concurrently to optimize database performance
    const [slots, total] = await Promise.all([
      Slot.find(query, null, options)
        .sort({ date: 1, startTime: 1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      Slot.countDocuments(query, options).exec(),
    ]);

    return {
      slots,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateStatus(id, status, options = {}) {
    return Slot.findByIdAndUpdate(
      id,
      { $set: { status } },
      { new: true, runValidators: true, ...options }
    );
  }

  async createMany(slotsData, options = {}) {
    return Slot.insertMany(slotsData, options);
  }

  async deleteMany(query, options = {}) {
    return Slot.deleteMany(query, options);
  }
}

module.exports = new SlotRepository();
