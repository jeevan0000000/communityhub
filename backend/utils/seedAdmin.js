const User = require('../models/User');

const seedAdmin = async () => {
  try {
    const exists = await User.findOne({ role: 'admin' });
    if (!exists) {
      await User.create({
        name: process.env.ADMIN_NAME || 'System Admin',
        email: process.env.ADMIN_EMAIL || 'admin@communityhub.com',
        password: process.env.ADMIN_PASSWORD || 'Admin@123456',
        role: 'admin',
        isVerified: true
      });
      console.log('✅ Admin user created');
    }
  } catch (err) {
    console.error('Admin seed error:', err.message);
  }
};

module.exports = seedAdmin;
