const mongoose = require('mongoose');
const constants = require('./constants');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(constants.MONGODB_URI);
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    
    // In Mongoose/MongoDB, dynamic index creation is turned on by default in dev/test,
    // but in production, we should listen to index events to make sure compound/unique indexes are created properly.
    mongoose.connection.on('index', (error) => {
      if (error) {
        console.error('[Database] Index building failed:', error);
      } else {
        console.log('[Database] Mongoose indexes built successfully.');
      }
    });

    return conn;
  } catch (error) {
    console.error(`[Database] Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
