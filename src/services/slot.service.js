const slotRepository = require('../repositories/slot.repository');

class SlotService {
  /**
   * Fetch paginated list of slots with optional status and date filters.
   */
  async getSlots(filters) {
    const { page, limit, startDate, endDate, status } = filters;
    
    // Enforce displaying only future slots relative to current server UTC time
    const now = new Date();
    const today = new Date(now);
    today.setUTCHours(0, 0, 0, 0);

    const currentHours = String(now.getUTCHours()).padStart(2, '0');
    const currentMinutes = String(now.getUTCMinutes()).padStart(2, '0');
    const currentTimeStr = `${currentHours}:${currentMinutes}`;

    // Query elements that are strictly after the current moment
    const futureFilter = {
      $or: [
        { date: { $gt: today } },
        { date: today, startTime: { $gt: currentTimeStr } },
      ],
    };

    const query = {
      $and: [futureFilter],
    };

    // Date range filtering (merged with future filters)
    if (startDate || endDate) {
      const dateFilter = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setUTCHours(0, 0, 0, 0);
        dateFilter.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setUTCHours(23, 59, 59, 999);
        dateFilter.$lte = end;
      }
      query.$and.push({ date: dateFilter });
    }

    // Filter by available/booked status
    if (status) {
      query.status = status;
    }

    return slotRepository.findPaginated(query, { page, limit });
  }

  /**
   * Lookup slot details.
   */
  async getSlotById(id) {
    return slotRepository.findById(id);
  }
}

module.exports = new SlotService();
