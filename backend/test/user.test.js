const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');

let mongo;

beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    const uri = mongo.getUri();
    await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongo.stop();
});

afterEach(async () => {
    await User.deleteMany({});
});

test('should hash password and compare correctly', async () => {
    const user = await User.create({ email: 'test@example.com', password: 'password123', name: 'Tester' });

    expect(user.password).not.toBe('password123');
    const match = await user.comparePassword('password123');
    expect(match).toBe(true);

    const wrong = await user.comparePassword('wrong');
    expect(wrong).toBe(false);
});
