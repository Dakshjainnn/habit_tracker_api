const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

const {
  createHabit,
  getAllHabits,
  getHabit,
  updateHabit,
  deleteHabit,
  trackHabit,
  getHabitHistory,
} = require('../controllers/habitController');

// All routes below this line will use the authentication middleware
router.use(authMiddleware);

// Base Habit CRUD routes: /api/v1/habits
router.route('/habits')
  .post(createHabit) // POST /habits
  .get(getAllHabits); // GET /habits

router.route('/habits/:id')
  .get(getHabit) // GET /habits/:id
  .put(updateHabit) // PUT /habits/:id
  .delete(deleteHabit); // DELETE /habits/:id

// Tracking routes: /api/v1/habits/:id/track and /api/v1/habits/:id/history
router.route('/habits/:id/track')
  .post(trackHabit); // POST /habits/:id/track (Mark as completed today)

router.route('/habits/:id/history')
  .get(getHabitHistory); // GET /habits/:id/history (Get last 7 days of logs)

module.exports = router;
