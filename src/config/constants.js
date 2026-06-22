require('dotenv').config();

const constants = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart-scheduler',
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT: {
    ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || 'local-development-access-secret-key-32-chars-long',
    REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'local-development-refresh-secret-key-32-chars-long',
    ACCESS_EXPIRATION: process.env.JWT_ACCESS_EXPIRATION || '15m',
    REFRESH_EXPIRATION: process.env.JWT_REFRESH_EXPIRATION || '7d',
  },
  CANCELLATION_WINDOW_HOURS: parseInt(process.env.CANCELLATION_WINDOW_HOURS || '2', 10),
};

module.exports = constants;
