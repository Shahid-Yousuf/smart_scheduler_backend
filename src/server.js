const app = require('./app');
const connectDB = require('./config/db');
const constants = require('./config/constants');

// Handle uncaught exceptions globally
process.on('uncaughtException', (err) => {
  console.error('[UNCAUGHT EXCEPTION] Shutting down...', err.name, err.message);
  process.exit(1);
});

// Connect to Database
connectDB();

// Start Server
const server = app.listen(constants.PORT, () => {
  console.log(`[Server] Application running in '${constants.NODE_ENV}' mode on port ${constants.PORT}`);
});

// Handle unhandled promise rejections globally
process.on('unhandledRejection', (err) => {
  console.error('[UNHANDLED REJECTION] Shutting down...', err.name, err.message);
  server.close(() => {
    process.exit(1);
  });
});
