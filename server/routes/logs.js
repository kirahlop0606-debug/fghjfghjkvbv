const express = require('express');
const LoginLog = require('../models/LoginLog');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/my-logins', async (req, res) => {
  try {
    const logs = LoginLog.findByUserId(req.user.id, 50);
    res.json(logs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка получения логов' });
  }
});

module.exports = router;
