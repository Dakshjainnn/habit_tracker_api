# Habit Tracker API

A secure and functional RESTful API for tracking user habits, built with Node.js, Express, and MongoDB (via Mongoose).

This API supports user authentication (JWT), CRUD operations for habits, advanced features like filtering, pagination, streak calculation, and is protected with rate limiting.

# Features

1. Secure Authentication: User registration and login via JWT.

2. Rate Limiting: Protects the API against brute-force and DDoS attacks (100 requests per user/IP per hour).

3. Habit Management (CRUD): Create, Read, Update, and Delete habits.

4. Daily Tracking: Log completion status, ensuring only one entry per day.

5. Streak Calculation: Calculates the current consecutive days streak for any habit.

6. Filtering & Pagination: Supports filtering habits by tag and paginating results.

# Setup and Installation

Follow these steps to get the API running on your local machine.

1. Prerequisites

You must have Node.js and [npm] installed. You also need a MongoDB database (local or cloud, like MongoDB Atlas).

2. Project Initialization

Run the following commands in your terminal to install all necessary packages:

# Install production and development dependencies
    npm install express mongoose dotenv bcryptjs jsonwebtoken express-rate-limit
    npm install -D nodemon


3. Environment Configuration

Create a file named .env in your project's root directory and add the following configuration variables. Replace the placeholders with your actual MongoDB connection string and a strong, random secret.

# MongoDB Connection String
MONGO_URI=mongodb://localhost:27017/habitTrackerDB

# JWT Configuration
JWT_SECRET=a-very-long-and-random-secret-key-for-signing-tokens
JWT_LIFETIME=30d

# API Rate Limiting (100 requests per 1 hour)
RATE_LIMIT_WINDOW_HOURS=1
RATE_LIMIT_MAX_REQUESTS=100


4. Running the Server

Start the application in development mode using nodemon (which restarts automatically on file changes).

npm run dev


The server will run on http://localhost:5000 (or the port you configured).

# MongoDB Schema Design

The application uses two main collections, connected via a reference (createdBy).

1. users Collection (from models/User.js)

        Field       Type        Description
        name        String      User's display name.
        email       String      Unique login credential.
        password    String      Securely hashed password using bcrypt.

2. habits Collection (from models/Habit.js)

        Field           Type        Description
        title           String      Name of the habit.
        description     String      Detailed goal of the habit.
        tags            [String]    Array of tags for filtering (e.g., ["health", "finance"]).
        reminderTime    String      Time string for reminders (e.g., "07:00 AM").
        frequency       String      daily or weekly.
        createdBy       ObjectId    Foreign key linking to the User who created the habit.
        trackingLogs    [Object]    Embedded array of completion records.
    # Tracking Log Schema (Embedded) FieldType

        Field           Type        Description

        date            Date        The date the habit was completed (normalized to UTC midnight).

# API Route Documentation

        All routes start with the base URL: http://localhost:5000/api/v1

        Feature             Method              Endpoint            Auth Required       Description         
        Register            POST                /auth/register      No                  Creates a new user and returns a JWT.

        Login               POST                /auth/login         No                  Authenticates user and returns a JWT.

        Create Habit        POST                /habits             Yes                 Creates a new habit for the logged-in user.

        Get Habits          GET                 /habits             Yes                 Returns all habits (supports filtering/pagination).

        Get Single          GET                 /habits/:id         Yes                 Returns a specific habit.

        Update Habit        PUT                 /habits/:id         Yes                 Updates habit details.

        Delete Habit        DELETE              /habits/:id         Yes                 Deletes a habit.

        Track               POST                /habits/:id/track   Yes                 Marks habit as completed for the current day.

        History             GET                 /habits/:id/history Yes                 Returns 7-day completion history and current streak.

# Filtering and Pagination (Query Parameters)

    Use the following query parameters with GET /habits:

        ?tag=health: Filters habits to only include those containing the tag "health".

        ?page=2: Returns the second page of results. (Defaults to page 1).

        ?limit=5: Sets the number of habits returned per page to 5. (Defaults to 10).

# JWT Usage and Example Requests 

All authenticated routes require you to send the JWT obtained during registration or login in the request header.

1. Register Request

        Header              Value

        Content-Type        application/json

        // POST http://localhost:5000/api/v1/auth/register
        {
            "name": "Test User",
            "email": "user@test.com",
            "password": "mysecurepassword"
        }


        Response (201 Created):

        {
            "user": { "name": "Test User", "email": "user@test.com" },
            "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." // <-- Copy this token
        }


2. Habit Creation (Authenticated Request)

        You must use the token you just received for this request.

        Header          Value

        Content-Type    application/json

        Authorization   Bearer <PASTE_YOUR_JWT_HERE>

        // POST http://localhost:5000/api/v1/habits
        {
            "title": "Learn Node.js",
            "description": "Code for 1 hour every evening.",
            "frequency": "daily",
            "tags": ["coding", "education"],
            "reminderTime": "8:00 PM"
        }


        Response (201 Created):

        {
            "habit": {
                "_id": "667d4f93a9d45e4e20b33b91", // <-- Habit ID for tracking
                "title": "Learn Node.js",
                // ... other fields
            }
        }


3. Get Habit History and Streak

        Header          Value

        Authorization   Bearer <PASTE_YOUR_JWT_HERE>

        // GET http://localhost:5000/api/v1/habits/667d4f93a9d45e4e20b33b91/history


        Response (200 OK):

        {
            "habitTitle": "Learn Node.js",
            "currentStreak": 1, 
            "history": [
                { "date": "10/24", "completed": false },
                // ...
                { "date": "10/29", "completed": true }
            ]
        }
