const mongoose = require('mongoose');
const User = require('../models/User');
const Task = require('../models/Task');
const Employee = require('../models/Employee');
require('dotenv').config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/aiva');
    console.log('Connected to MongoDB');

    // Create a test user
    let user = await User.findOne({ email: 'alex@aiva.ai' });
    if (!user) {
      user = await User.create({
        name: 'Alex Sovereign',
        email: 'alex@aiva.ai',
        password: 'password123',
        role: 'admin'
      });
      console.log('Created test user');
    }

    // Create an employee profile for them
    let employee = await Employee.findOne({ userId: user._id });
    if (!employee) {
      await Employee.create({
        userId: user._id,
        name: user.name,
        email: user.email,
        position: 'Founder & CEO',
        department: 'Executive'
      });
      console.log('Created employee profile');
    }


    // Create some tasks
    await Task.deleteMany({ assignedTo: user._id });
    const tasks = [
      { title: 'Finalize Roadmap', description: 'Complete the Q3 strategy doc', priority: 'high', status: 'completed', assignedTo: user._id, assignedBy: user._id },
      { title: 'API Integration', description: 'Sync with the backend services', priority: 'medium', status: 'in-progress', assignedTo: user._id, assignedBy: user._id },
      { title: 'UI Audit', description: 'Review the new components', priority: 'low', status: 'pending', assignedTo: user._id, assignedBy: user._id },
      { title: 'Security Patch', description: 'Update dependencies', priority: 'high', status: 'completed', assignedTo: user._id, assignedBy: user._id },
      { title: 'Team Meeting', description: 'Weekly sync', priority: 'medium', status: 'pending', assignedTo: user._id, assignedBy: user._id }
    ];

    await Task.insertMany(tasks);
    console.log('Inserted mock tasks');

    console.log('Seeding complete!');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();
