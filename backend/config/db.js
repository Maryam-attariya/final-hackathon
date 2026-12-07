
const mongoose = require('mongoose');
const dns = require('dns');

dns.setServers(['1.1.1.1', '1.0.0.1']);

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGO_URI;

    if (!mongoURI) {
      throw new Error('MONGO_URI missing in environment variables');
    }

    if (mongoose.connection.readyState === 1) {
      return;
    }

    console.log('Connecting to MongoDB...');

    await mongoose.connect(mongoURI, {
      serverSelectionTimeoutMS: 15000,
    });

    console.log('MongoDB Connected Successfully!');
  } catch (error) {
    console.error('MongoDB Connection Error:', error.message);
    throw error;
  }
};

module.exports = connectDB;
