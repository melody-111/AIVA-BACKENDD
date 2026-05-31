const express = require('express');
const router = express.Router();
const {
  createMeeting,
  getMeetings,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
  getUpcomingMeetings,
  joinMeeting
} = require('../controllers/meetingController');
const { protect } = require('../middlewares/auth');

router.route('/')
  .get(protect, getMeetings)
  .post(protect, createMeeting);

router.route('/upcoming')
  .get(protect, getUpcomingMeetings);

router.route('/:id/join')
  .post(protect, joinMeeting);

router.route('/:id')
  .get(protect, getMeetingById)
  .put(protect, updateMeeting)
  .delete(protect, deleteMeeting);

module.exports = router;
