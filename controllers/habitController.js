const Habit = require('../models/Habit');

// Helper function to normalize date to midnight UTC for consistent comparison
// This is crucial because logs stored in MongoDB contain time stamps, but we only care about the day.
const normalizeDate = (date) => new Date(new Date(date).setUTCHours(0, 0, 0, 0));

// POST /habits
const createHabit = async (req, res) => {
    try {
        // Add createdBy field from the JWT payload
        req.body.createdBy = req.user.userId;
        
        // The new fields (tags, reminderTime) are automatically included from req.body
        const habit = await Habit.create(req.body);
        res.status(201).json({ habit });
    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        console.error(error);
        res.status(500).json({ msg: 'Habit creation failed.' });
    }
};

// GET /habits?tag=health&page=1&limit=10
const getAllHabits = async (req, res) => {
    try {
        const { tag } = req.query; // NEW: Get tag for filtering
        const queryObject = { createdBy: req.user.userId };

        // --- NEW: Filtering Logic (Filtering by Tag) ---
        if (tag) {
            // $in operator checks if the 'tags' array contains the queried tag
            // We use toLowerCase() because the model saves tags as lowercase
            queryObject.tags = { $in: [tag.toLowerCase()] };
        }

        let result = Habit.find(queryObject);

        // --- NEW: Pagination Logic ---
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const skip = (page - 1) * limit; // How many documents to skip before starting the list

        result = result.skip(skip).limit(limit);

        const habits = await result;
        
        // To calculate total pages, we need the total count of documents matching the filter
        const totalHabits = await Habit.countDocuments(queryObject);
        const numOfPages = Math.ceil(totalHabits / limit);

        res.status(200).json({ 
            habits, 
            totalHabits, 
            numOfPages,
            currentPage: page
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Failed to fetch habits.' });
    }
};

// GET /habits/:id
const getHabit = async (req, res) => {
    try {
        const { id: habitId } = req.params;
        const habit = await Habit.findOne({
            _id: habitId,
            createdBy: req.user.userId,
        });

        if (!habit) {
            return res.status(404).json({ msg: `No habit with id: ${habitId}` });
        }
        res.status(200).json({ habit });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Failed to fetch habit.' });
    }
};

// PUT /habits/:id
const updateHabit = async (req, res) => {
    try {
        const { id: habitId } = req.params;
        // Destructure all possible fields, including the new ones
        const { title, description, frequency, tags, reminderTime } = req.body;

        // Basic validation for core fields
        if (!title || !description || !frequency) {
            return res.status(400).json({ msg: 'Title, description, and frequency cannot be empty.' });
        }

        const habit = await Habit.findOneAndUpdate(
            { _id: habitId, createdBy: req.user.userId },
            { title, description, frequency, tags, reminderTime }, // Pass all fields, Mongoose handles the update
            { new: true, runValidators: true } // Return the updated document and run schema validation
        );

        if (!habit) {
            return res.status(404).json({ msg: `No habit with id: ${habitId}` });
        }
        res.status(200).json({ habit });
    } catch (error) {
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(val => val.message);
            return res.status(400).json({ msg: messages.join(', ') });
        }
        console.error(error);
        res.status(500).json({ msg: 'Failed to update habit.' });
    }
};

// DELETE /habits/:id
const deleteHabit = async (req, res) => {
    try {
        const { id: habitId } = req.params;
        const habit = await Habit.findOneAndDelete({
            _id: habitId,
            createdBy: req.user.userId,
        });

        if (!habit) {
            return res.status(404).json({ msg: `No habit with id: ${habitId}` });
        }
        res.status(200).json({ msg: 'Habit deleted successfully.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Failed to delete habit.' });
    }
};

// POST /habits/:id/track
const trackHabit = async (req, res) => {
    try {
        const { id: habitId } = req.params;
        const today = normalizeDate(new Date());

        const habit = await Habit.findOne({
            _id: habitId,
            createdBy: req.user.userId,
        });

        if (!habit) {
            return res.status(404).json({ msg: `No habit with id: ${habitId}` });
        }
        
        // Check if habit is already tracked today by comparing normalized dates
        const alreadyTracked = habit.trackingLogs.some(log => 
            normalizeDate(log.date).getTime() === today.getTime()
        );

        if (alreadyTracked) {
            return res.status(400).json({ msg: 'Habit already tracked for today.' });
        }

        // Add the new log entry
        habit.trackingLogs.push({ date: today });
        await habit.save();

        res.status(200).json({ msg: 'Habit tracked successfully for today.', log: { date: today } });

    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Failed to track habit.' });
    }
};

// GET /habits/:id/history
const getHabitHistory = async (req, res) => {
    try {
        const { id: habitId } = req.params;
        const habit = await Habit.findOne({
            _id: habitId,
            createdBy: req.user.userId,
        });

        if (!habit) {
            return res.status(404).json({ msg: `No habit with id: ${habitId}` });
        }

        const logs = habit.trackingLogs;
        const historyMap = {};
        const MAX_DAYS = 7;
        
        let currentDate = normalizeDate(new Date()); 
        let currentStreak = 0; // NEW: Streak counter
        let streakBroken = false;

        const logDates = logs.map(log => normalizeDate(log.date).toISOString().substring(0, 10));
        logDates.forEach(date => historyMap[date] = true);
        
        const history = [];

        for (let i = 0; i < MAX_DAYS; i++) {
            const dateString = currentDate.toISOString().substring(0, 10);
            const isCompleted = historyMap[dateString] === true;

            // --- NEW: Streak Calculation Logic ---
            // The streak calculation only counts *consecutive* days leading up to today.
            if (isCompleted && !streakBroken) {
                currentStreak++;
            } else {
                // If it's not completed, the streak is broken for this day and all previous days
                streakBroken = true;
            }

            history.push({
                // Format date for frontend display (e.g., 10/29)
                date: currentDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' }), 
                completed: isCompleted,
            });

            // Move to the previous day
            currentDate.setDate(currentDate.getDate() - 1); 
        }

        // Reverse the history array so the oldest day is first (better for graphing/display)
        const reversedHistory = history.reverse();

        res.status(200).json({
            habitTitle: habit.title,
            currentStreak, // NEW: Include the calculated streak
            history: reversedHistory
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ msg: 'Failed to retrieve habit history.' });
    }
};

module.exports = {
    createHabit,
    getAllHabits,
    getHabit,
    updateHabit,
    deleteHabit,
    trackHabit,
    getHabitHistory,
};
