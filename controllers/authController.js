const User = require('../models/User');

// POST /register
const register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    // Using raw status code 400 (Bad Request)
    return res.status(400).json({ msg: 'Please provide name, email, and password.' });
  }

  try {
    // Mongoose pre('save') middleware handles the password hashing
    const user = await User.create({ ...req.body });
    
    // Create a JWT token for the new user
    const token = user.createJWT();
    
    // Using raw status code 201 (Created)
    res.status(201).json({ 
        user: { name: user.name, email: user.email }, 
        token 
    });
  } catch (error) {
    // Handle duplicate email error (MongoDB code 11000)
    if (error.code === 11000) {
        // Using raw status code 400 (Bad Request)
        return res.status(400).json({ msg: 'Email already in use.' });
    }
    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map(val => val.message);
        // Using raw status code 400 (Bad Request)
        return res.status(400).json({ msg: messages.join(', ') });
    }
    console.error(error);
    // Using raw status code 500 (Internal Server Error)
    res.status(500).json({ msg: 'Registration failed. Please try again.' });
  }
};

// POST /login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    // Using raw status code 400 (Bad Request)
    return res.status(400).json({ msg: 'Please provide email and password.' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      // Using raw status code 401 (Unauthorized/Invalid Credentials)
      return res.status(401).json({ msg: 'Invalid Credentials.' });
    }

    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      // Using raw status code 401 (Unauthorized/Invalid Credentials)
      return res.status(401).json({ msg: 'Invalid Credentials.' });
    }
    
    
    const token = user.createJWT();
    // Using raw status code 200 (OK)
    res.status(200).json({ 
        user: { name: user.name, email: user.email }, 
        token 
    });

  } catch (error) {
    console.error(error);
    // Using raw status code 500 (Internal Server Error)
    res.status(500).json({ msg: 'Login failed. Please try again.' });
  }
};

module.exports = {
  register,
  login,
};
