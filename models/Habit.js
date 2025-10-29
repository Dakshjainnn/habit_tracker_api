const mongoose = require('mongoose');

// Schema for tracking log entries
const TrackingLogSchema = new mongoose.Schema({
    date: {
        type: Date,
        required: [true, 'Log date must be provided.'],
        // Set time to midnight (00:00:00) for consistent daily tracking
        default: () => new Date(new Date().setUTCHours(0, 0, 0, 0)),
        unique: true // Ensures only one log per day per habit
    },
});

const HabitSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Habit title is required.'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters.']
    },
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot be more than 500 characters.']
    },
    frequency: {
        type: String,
        enum: ['daily', 'weekly'],
        default: 'daily',
    },
    // NEW FEATURE: Array to store tags (e.g., ['health', 'finance']).
    // This allows easy filtering by tag in the controller.
    tags: {
        type: [String], // Defines the field as an array of strings
        default: [],
        // Mongoose Setter: Ensures tags are always lowercase and trimmed before saving
        set: (tags) => tags.map(tag => tag.trim().toLowerCase()).filter(tag => tag.length > 0)
    },
    // NEW FEATURE: Stores a time string for reminders (e.g., "07:00" or "4:30 PM").
    // We store it as a string since we are only storing the time, not scheduling a notification.
    reminderTime: {
        type: String,
        trim: true,
        default: null
    },
    // Reference to the User who owns this habit
    createdBy: {
        type: mongoose.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // Array to store the daily completion logs
    trackingLogs: [TrackingLogSchema],
}, {
    timestamps: true // Adds createdAt and updatedAt fields
});

module.exports = mongoose.model('Habit', HabitSchema);
