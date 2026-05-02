const express = require('express');
const Friend = require('../models/Friend');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const friends = Friend.getFriends(req.user.id);
    res.json(friends);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка получения друзей' });
  }
});

router.post('/request', async (req, res) => {
  try {
    const { username } = req.body;
    const friend = User.findByUsername(username);
    
    if (!friend) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    
    if (friend.id === req.user.id) {
      return res.status(400).json({ error: 'Нельзя добавить себя в друзья' });
    }
    
    Friend.sendRequest(req.user.id, friend.id);
    res.json({ message: 'Запрос отправлен' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка отправки запроса' });
  }
});

router.post('/accept/:friendId', async (req, res) => {
  try {
    Friend.acceptRequest(req.user.id, parseInt(req.params.friendId));
    res.json({ message: 'Запрос принят' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка принятия запроса' });
  }
});

router.delete('/:friendId', async (req, res) => {
  try {
    Friend.removeFriend(req.user.id, parseInt(req.params.friendId));
    res.json({ message: 'Друг удален' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка удаления друга' });
  }
});

module.exports = router;
