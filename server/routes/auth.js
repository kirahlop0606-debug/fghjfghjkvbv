const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const LoginLog = require('../models/LoginLog');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const parseUserAgent = (userAgent) => {
  const device = /mobile/i.test(userAgent) ? 'Mobile' : 'Desktop';
  const browser = userAgent.match(/(chrome|safari|firefox|edge|opera)/i)?.[0] || 'Unknown';
  const os = userAgent.match(/(windows|mac|linux|android|ios)/i)?.[0] || 'Unknown';
  return { device, browser, os };
};

router.post('/register', [
  body('username').trim().isLength({ min: 3, max: 30 }),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { username, email, password } = req.body;

    const existingUser = User.findByEmail(email) || User.findByUsername(username);
    if (existingUser) {
      return res.status(400).json({ error: 'Пользователь уже существует' });
    }

    const user = User.create(username, email, password);
    
    if (!user) {
      return res.status(500).json({ error: 'Ошибка создания пользователя' });
    }
    
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    const { device, browser, os } = parseUserAgent(req.headers['user-agent']);
    LoginLog.create(user.id, req.ip, req.headers['user-agent'], device, browser, os);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').exists()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;
    const user = User.findByEmail(email);

    if (!user) {
      LoginLog.create(null, req.ip, req.headers['user-agent'], null, null, null, false);
      return res.status(401).json({ error: 'Неверные учетные данные' });
    }

    const isMatch = User.comparePassword(password, user.password);
    if (!isMatch) {
      LoginLog.create(user.id, req.ip, req.headers['user-agent'], null, null, null, false);
      return res.status(401).json({ error: 'Неверные учетные данные' });
    }

    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    const { device, browser, os } = parseUserAgent(req.headers['user-agent']);
    LoginLog.create(user.id, req.ip, req.headers['user-agent'], device, browser, os);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        avatar: user.avatar
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

router.get('/me', authenticate, async (req, res) => {
  res.json({
    id: req.user.id,
    username: req.user.username,
    email: req.user.email,
    avatar: req.user.avatar,
    status: req.user.status
  });
});

module.exports = router;
