const express = require('express');
const Server = require('../models/Server');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    const server = Server.create(name, req.user.id);
    res.status(201).json(server);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка создания сервера' });
  }
});

router.get('/', async (req, res) => {
  try {
    const servers = Server.findByUserId(req.user.id);
    res.json(servers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка получения серверов' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const server = Server.findById(req.params.id);

    if (!server) {
      return res.status(404).json({ error: 'Сервер не найден' });
    }

    const isMember = server.members.some(m => m.id === req.user.id);
    if (!isMember) {
      return res.status(403).json({ error: 'Доступ запрещен' });
    }

    res.json(server);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка получения сервера' });
  }
});

router.post('/:id/channels', async (req, res) => {
  try {
    const { name, type } = req.body;
    const server = Server.findById(req.params.id);

    if (!server) {
      return res.status(404).json({ error: 'Сервер не найден' });
    }

    if (server.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Только владелец может создавать каналы' });
    }

    const channel = Server.createChannel(server.id, name, type || 'text');
    const updatedServer = Server.findById(server.id);

    res.status(201).json(updatedServer);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка создания канала' });
  }
});

module.exports = router;
