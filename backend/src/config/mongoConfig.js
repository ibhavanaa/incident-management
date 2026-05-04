'use strict';
require('dotenv').config();
const mongoose = require('mongoose');

const MONGO_URI =
  process.env.MONGO_URI ||
  'mongodb://ims_user:ims_pass@localhost:27017/ims_signals?authSource=admin';

async function connectMongo() {
  let attempts = 0;
  const maxAttempts = 5;

  while (attempts < maxAttempts) {
    try {
      await mongoose.connect(MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
      });
      console.log('[MongoDB] Connection established successfully.');
      return;
    } catch (err) {
      attempts++;
      console.error(`[MongoDB] Attempt ${attempts}/${maxAttempts} failed: ${err.message}`);
      if (attempts >= maxAttempts) throw err;
      const delay = Math.pow(2, attempts) * 1000;
      console.log(`[MongoDB] Retrying in ${delay / 1000}s...`);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('[MongoDB] Disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('[MongoDB] Reconnected.');
});

module.exports = { connectMongo, mongoose };
