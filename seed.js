const mongoose = require('mongoose');
const User = require('./models/User');
const Employee = require('./models/Employee');
const Task = require('./models/Task');
const Meeting = require('./models/Meeting');
require('dotenv').config();

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/aiva');
    console.log('Connected to MongoDB');

    // Clear existing
    await User.deleteMany({});
    await Employee.deleteMany({});
    await Task.deleteMany({});
    await Meeting.deleteMany({});

    // Create Admin
    const admin = await User.create({
      name: 'Vikram Admin',
      email: 'vikram@aiva.ai',
      password: 'password123',
      role: 'admin'
    });

    // Create Employees
    const emp1 = await User.create({
      name: 'Rahul Sharma',
      email: 'rahul@aiva.ai',
      password: 'password123',
      role: 'employee'
    });

    const emp2 = await User.create({
      name: 'Priya Patel',
      email: 'priya@aiva.ai',
      password: 'password123',
      role: 'employee'
    });
    
    const emp3 = await User.create({
      name: 'Amit Singh',
      email: 'amit@aiva.ai',
      password: 'password123',
      role: 'employee'
    });

    await Employee.create([
      {
        userId: emp1._id,
        department: 'Engineering',
        position: 'Senior Developer',
        tasksCompleted: 45,
        tasksPending: 3,
        productivityScore: 94,
        attendanceDays: 22,
        leaveStatus: 'Working'
      },
      {
        userId: emp2._id,
        department: 'Design',
        position: 'UI/UX Lead',
        tasksCompleted: 38,
        tasksPending: 1,
        productivityScore: 97,
        attendanceDays: 24,
        leaveStatus: 'Working'
      },
      {
        userId: emp3._id,
        department: 'Marketing',
        position: 'Campaign Manager',
        tasksCompleted: 15,
        tasksPending: 5,
        productivityScore: 75,
        attendanceDays: 14,
        leaveStatus: 'On Leave'
      }
    ]);

    console.log('Seed successful. You can login with vikram@aiva.ai / password123');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
