const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

// Import routes
const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const meetingRoutes = require('./routes/meetings');
const aiRoutes = require('./routes/ai');
const employeeRoutes = require('./routes/employees');
const reportRoutes = require('./routes/reports');

// Initialize app
const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'http://localhost:3000',
      'http://localhost:5173'
    ],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');

// Middleware
app.use(helmet()); // Set security HTTP headers

app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:3000',
    'http://localhost:5173'
  ],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000 // limit each IP to 1000 requests per windowMs for high availability
});
app.use('/api', limiter);

app.use(express.json({ limit: '10kb' })); // Body parser, limit payload
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Data sanitization against XSS
app.use(xss());

// Make io accessible to routes
app.set('io', io);

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/aiva')
  .then(() => console.log('✅ MongoDB connected'))
  .catch((err) => console.error('❌ MongoDB connection error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/reports', reportRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'AIVA Backend is running' });
});

// Test trigger for automated meeting
app.post('/api/test-trigger', async (req, res) => {
  const io = req.app.get('io');
  const Meeting = require('./models/Meeting');
  const Employee = require('./models/Employee');
  
  const employees = await Employee.find().populate('userId');
  const participantIds = employees.map(e => e.userId._id);
  
  const meeting = await Meeting.create({
    title: "Anonymous Mandatory Weekend Sync",
    description: "Automated mandatory sync for all employees. Attendance is strictly monitored.",
    organizer: participantIds[0],
    participants: participantIds,
    startTime: new Date(),
    endTime: new Date(new Date().getTime() + 15 * 60000),
    location: 'Virtual',
    status: 'in-progress'
  });

  io.emit('mandatory-meeting-started', meeting);
  res.json({ success: true, message: 'Triggered meeting successfully!', meeting });
});

// WebSocket connection
io.on('connection', (socket) => {
  console.log('✅ Client connected:', socket.id);

  // Initialize scheduler on first connect (or just after server start)
  if (!global.schedulerInitialized) {
    initScheduler(io);
    global.schedulerInitialized = true;
  }

  socket.on('join-room', (userId) => {
    socket.join(`user-${userId}`);
    console.log(`User ${userId} joined room`);
  });

  socket.on('disconnect', () => {
    console.log('❌ Client disconnected:', socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

module.exports = { app, io };
