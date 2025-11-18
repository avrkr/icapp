import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    // Check if admin already exists
    const adminExists = await User.findOne({ email: 'admin@example.com' });
    
    if (!adminExists) {
      const admin = new User({
        name: 'Admin',
        email: 'admin@example.com',
        password: 'Test@123',
        extensions: '000',
        team: 'Administration',
        role: 'admin',
        passwordChanged: true
      });
      
      await admin.save();
      console.log('Admin user created successfully');
      console.log('Email: admin@example.com');
      console.log('Password: Test@123');
    } else {
      console.log('Admin user already exists');
      console.log('Email: admin@example.com');
      console.log('Password: Use the existing password or reset it');
    }
    
    await mongoose.connection.close();
    console.log('Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding admin:', error);
    process.exit(1);
  }
};

seedAdmin();