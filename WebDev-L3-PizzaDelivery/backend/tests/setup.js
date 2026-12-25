const { MongoMemoryReplSet } = require('mongodb-memory-server');
const mongoose = require('mongoose');

// Set required test environment variables before loading env.js
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-that-is-at-least-32-characters-long';
process.env.RAZORPAY_KEY_ID = 'rzp_test_mock_key_id';
process.env.RAZORPAY_KEY_SECRET = 'mock_razorpay_secret_key';
process.env.RAZORPAY_WEBHOOK_SECRET = 'mock_webhook_secret';
process.env.MONGODB_URI = 'mongodb://localhost:27017/pizza_test';
process.env.CLIENT_URL = 'http://localhost:5173';

let replSet;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  const uri = replSet.getUri();
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) {
    await replSet.stop();
  }
});
