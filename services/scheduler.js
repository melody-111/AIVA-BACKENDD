const cron = require('node-cron');
const Meeting = require('../models/Meeting');
const User = require('../models/User');
const Employee = require('../models/Employee');

// Store the active mandatory meeting ID
let activeMandatoryMeetingId = null;

const initScheduler = (io) => {
  console.log('✅ Cron Scheduler Initialized');

  // 1. Trigger Mandatory Meeting every Friday and Saturday at 19:30 (7:30 PM)
  cron.schedule('30 19 * * 5,6', async () => {
    try {
      console.log('🔥 TRIGGERING MANDATORY WEEKEND MEETING 🔥');
      
      // Get all employees (to assign to meeting)
      const employees = await Employee.find().populate('userId');
      const participantIds = employees.map(e => e.userId._id);
      
      // Create the meeting
      const meeting = await Meeting.create({
        title: "Anonymous Mandatory Weekend Sync",
        description: "Automated mandatory sync for all employees. Attendance is strictly monitored.",
        organizer: participantIds[0], // Arbitrary organizer
        participants: participantIds,
        startTime: new Date(),
        endTime: new Date(new Date().getTime() + 15 * 60000), // 15 min duration
        location: 'Virtual',
        status: 'in-progress'
      });

      activeMandatoryMeetingId = meeting._id;

      // Broadcast to ALL users
      io.emit('mandatory-meeting-started', meeting);
      console.log(`✅ Broadcasted meeting ${meeting._id} to all users.`);
      
    } catch (error) {
      console.error('❌ Error triggering mandatory meeting:', error);
    }
  });

  // 2. Punish absent users every Friday and Saturday at 19:45 (7:45 PM)
  cron.schedule('45 19 * * 5,6', async () => {
    try {
      console.log('⚖️ CHECKING MANDATORY MEETING ATTENDANCE ⚖️');
      
      if (!activeMandatoryMeetingId) {
        console.log('No active mandatory meeting found to check.');
        return;
      }

      const meeting = await Meeting.findById(activeMandatoryMeetingId);
      if (!meeting) return;

      // Close the meeting
      meeting.status = 'completed';
      await meeting.save();

      const { participants, attendedBy } = meeting;

      // Find who didn't attend
      const absentUserIds = participants.filter(
        userId => !attendedBy.includes(userId)
      );

      console.log(`Absent users count: ${absentUserIds.length}`);

      // Punish absent users
      for (const userId of absentUserIds) {
        const employee = await Employee.findOne({ userId });
        if (employee) {
          // Reduce productivity score by 15 points
          employee.productivityScore = Math.max(0, employee.productivityScore - 15);
          await employee.save();
          console.log(`Penalized employee ID ${employee._id} for missing mandatory meeting.`);
        }
      }

      // Reset
      activeMandatoryMeetingId = null;

    } catch (error) {
      console.error('❌ Error checking attendance:', error);
    }
  });
};

module.exports = { initScheduler };
