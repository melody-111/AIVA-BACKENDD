const Meeting = require('../models/Meeting');
const User = require('../models/User');
const Log = require('../models/Log');

// @desc    Create a new meeting
// @route   POST /api/meetings
// @access  Private
const createMeeting = async (req, res) => {
  try {
    const { title, description, participants, startTime, endTime, location, meetingLink } = req.body;

    // Verify all participants exist
    const validParticipants = await User.find({ _id: { $in: participants } });
    if (validParticipants.length !== participants.length) {
      return res.status(400).json({ message: 'One or more participants not found' });
    }

    const meeting = await Meeting.create({
      title,
      description,
      organizer: req.user._id,
      participants,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      location: location || 'Virtual',
      meetingLink: meetingLink || ''
    });

    // Log the action
    await Log.create({
      userId: req.user._id,
      action: 'create_meeting',
      entityType: 'meeting',
      entityId: meeting._id,
      details: { title, participants }
    });

    // Emit socket event to all participants
    const io = req.app.get('io');
    participants.forEach(participantId => {
      io.to(`user-${participantId}`).emit('meeting-created', meeting);
    });

    res.status(201).json(meeting);
  } catch (error) {
    console.error('Create meeting error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all meetings
// @route   GET /api/meetings
// @access  Private
const getMeetings = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    
    const filter = {};
    
    // If user is employee, only show meetings they're involved in
    if (req.user.role === 'employee') {
      filter.$or = [
        { organizer: req.user._id },
        { participants: req.user._id }
      ];
    }
    
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.startTime = {};
      if (startDate) filter.startTime.$gte = new Date(startDate);
      if (endDate) filter.startTime.$lte = new Date(endDate);
    }

    const meetings = await Meeting.find(filter)
      .populate('organizer', 'name email')
      .populate('participants', 'name email')
      .sort({ startTime: 1 });

    res.json(meetings);
  } catch (error) {
    console.error('Get meetings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get single meeting
// @route   GET /api/meetings/:id
// @access  Private
const getMeetingById = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('organizer', 'name email')
      .populate('participants', 'name email')
      .populate('actionItems.assignedTo', 'name email');

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    // Check if user has access
    const isParticipant = meeting.participants.some(p => p._id.toString() === req.user._id.toString());
    const isOrganizer = meeting.organizer._id.toString() === req.user._id.toString();
    
    if (req.user.role === 'employee' && !isParticipant && !isOrganizer) {
      return res.status(403).json({ message: 'Not authorized to access this meeting' });
    }

    res.json(meeting);
  } catch (error) {
    console.error('Get meeting error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Update meeting
// @route   PUT /api/meetings/:id
// @access  Private
const updateMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    // Check if user is organizer or admin
    if (req.user.role === 'employee' && meeting.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this meeting' });
    }

    const { title, description, participants, startTime, endTime, location, meetingLink, status, summary, actionItems } = req.body;
    
    if (title) meeting.title = title;
    if (description !== undefined) meeting.description = description;
    if (participants) meeting.participants = participants;
    if (startTime) meeting.startTime = new Date(startTime);
    if (endTime) meeting.endTime = new Date(endTime);
    if (location) meeting.location = location;
    if (meetingLink !== undefined) meeting.meetingLink = meetingLink;
    if (status) meeting.status = status;
    if (summary !== undefined) meeting.summary = summary;
    if (actionItems) meeting.actionItems = actionItems;

    await meeting.save();

    // Log the action
    await Log.create({
      userId: req.user._id,
      action: 'update_meeting',
      entityType: 'meeting',
      entityId: meeting._id,
      details: { status: meeting.status }
    });

    // Emit socket event
    const io = req.app.get('io');
    meeting.participants.forEach(participantId => {
      io.to(`user-${participantId}`).emit('meeting-updated', meeting);
    });

    res.json(meeting);
  } catch (error) {
    console.error('Update meeting error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Delete meeting
// @route   DELETE /api/meetings/:id
// @access  Private
const deleteMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    // Check if user is organizer or admin
    if (req.user.role === 'employee' && meeting.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this meeting' });
    }

    await meeting.deleteOne();

    // Log the action
    await Log.create({
      userId: req.user._id,
      action: 'delete_meeting',
      entityType: 'meeting',
      entityId: meeting._id,
      details: { title: meeting.title }
    });

    res.json({ message: 'Meeting deleted successfully' });
  } catch (error) {
    console.error('Delete meeting error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get upcoming meetings
// @route   GET /api/meetings/upcoming
// @access  Private
const getUpcomingMeetings = async (req, res) => {
  try {
    const now = new Date();
    
    const filter = {
      startTime: { $gte: now },
      status: 'scheduled'
    };
    
    // If user is employee, only show their meetings
    if (req.user.role === 'employee') {
      filter.$or = [
        { organizer: req.user._id },
        { participants: req.user._id }
      ];
    }

    const meetings = await Meeting.find(filter)
      .populate('organizer', 'name email')
      .populate('participants', 'name email')
      .sort({ startTime: 1 })
      .limit(10);

    res.json(meetings);
  } catch (error) {
    console.error('Get upcoming meetings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Join meeting (mark attendance)
// @route   POST /api/meetings/:id/join
// @access  Private
const joinMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findById(req.params.id);

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found' });
    }

    // Add user to attendedBy if not already there
    if (!meeting.attendedBy.includes(req.user._id)) {
      meeting.attendedBy.push(req.user._id);
      await meeting.save();
    }

    res.json({ message: 'Successfully joined meeting and marked attendance' });
  } catch (error) {
    console.error('Join meeting error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = {
  createMeeting,
  getMeetings,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
  getUpcomingMeetings,
  joinMeeting
};
