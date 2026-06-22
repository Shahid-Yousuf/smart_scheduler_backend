const User = require('../models/user.model');

class UserRepository {
  async findById(id, options = {}) {
    return User.findById(id, null, options);
  }

  async findByEmail(email, options = {}) {
    return User.findOne({ email }, null, options);
  }

  async create(userData, options = {}) {
    const user = new User(userData);
    return user.save(options);
  }

  async updateById(id, updateData, options = {}) {
    return User.findByIdAndUpdate(id, updateData, { new: true, ...options });
  }

  async addRefreshToken(userId, token, options = {}) {
    return User.findByIdAndUpdate(
      userId,
      { $push: { refreshTokens: token } },
      { new: true, ...options }
    );
  }

  async removeRefreshToken(userId, token, options = {}) {
    return User.findByIdAndUpdate(
      userId,
      { $pull: { refreshTokens: token } },
      { new: true, ...options }
    );
  }

  async clearAllRefreshTokens(userId, options = {}) {
    return User.findByIdAndUpdate(
      userId,
      { $set: { refreshTokens: [] } },
      { new: true, ...options }
    );
  }
}

module.exports = new UserRepository();
