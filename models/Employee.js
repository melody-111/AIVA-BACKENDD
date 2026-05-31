const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  department: {
    type: String,
    required: true
  },
  position: {
    type: String,
    required: true
  },
  skills: [{
    type: String
  }],
  managerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  tasksCompleted: {
    type: Number,
    default: 0
  },
  tasksPending: {
    type: Number,
    default: 0
  },
  productivityScore: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  availability: {
    type: String,
    enum: ['available', 'busy', 'offline'],
    default: 'available'
  },
  leaveStatus: {
    type: String,
    enum: ['Working', 'On Leave', 'Off'],
    default: 'Working'
  },
  attendanceDays: {
    type: Number,
    default: 0
  },
  location: {
    type: String,
    default: 'India'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Employee', employeeSchema);
