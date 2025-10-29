const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ msg: 'Authentication invalid: No token provided.' });
  }

  // Extract the token (skipping 'Bearer ')
  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // This allows subsequent controllers to know who the request is from
    req.user = { userId: payload.userId, name: payload.name };
    next();
  } catch (error) {
    // If verification fails (expired, invalid signature)
    return res.status(401).json({ msg: 'Authentication invalid: Token expired or invalid.' });
  }
};

module.exports = auth;
