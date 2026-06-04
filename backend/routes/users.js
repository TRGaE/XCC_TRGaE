const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../database/init');

router.get('/', (req, res) => {
  const users = db.prepare('SELECT id, username, age, phone, address, careLevel, avatar, role, createdAt FROM users').all();
  res.json(users);
});

router.get('/:id', (req, res) => {
  const user = db.prepare('SELECT id, username, age, phone, address, careLevel, avatar, role, createdAt FROM users WHERE id = ?').get(req.params.id);
  if (user) {
    res.json(user);
  } else {
    res.status(404).json({ message: '用户不存在' });
  }
});

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.json({ success: false, message: '请输入用户名和密码' });
  }

  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  
  if (user && user.password) {
    const isValid = bcrypt.compareSync(password, user.password);
    if (isValid) {
      const { password, ...userWithoutPassword } = user;
      res.json({ success: true, message: '登录成功', user: userWithoutPassword });
    } else {
      res.json({ success: false, message: '用户名或密码错误' });
    }
  } else {
    res.json({ success: false, message: '用户名或密码错误' });
  }
});

router.post('/register', (req, res) => {
  const { username, password, age, phone, address, careLevel } = req.body;

  if (!username || !password || !phone) {
    return res.json({ success: false, message: '请填写用户名、密码和电话' });
  }

  const existingUser = db.prepare('SELECT * FROM users WHERE username = ? OR phone = ?').get(username, phone);
  if (existingUser) {
    return res.json({ success: false, message: '用户名或电话已存在' });
  }

  try {
    const hashedPassword = bcrypt.hashSync(password, 10);
    const result = db.prepare(
      'INSERT INTO users (username, password, age, phone, address, careLevel) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(username, hashedPassword, age || null, phone, address || '', careLevel || '初级护理');

    const newUser = db.prepare('SELECT id, username, age, phone, address, careLevel, avatar, role, createdAt FROM users WHERE id = ?').get(result.lastInsertRowid);
    res.json({ success: true, message: '注册成功', user: newUser });
  } catch (error) {
    res.json({ success: false, message: '注册失败：' + error.message });
  }
});

router.put('/:id', (req, res) => {
  const { username, age, phone, address, careLevel, avatar } = req.body;
  const userId = req.params.id;

  const existingUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!existingUser) {
    return res.status(404).json({ success: false, message: '用户不存在' });
  }

  try {
    db.prepare(`
      UPDATE users SET username = ?, age = ?, phone = ?, address = ?, careLevel = ?, avatar = ?
      WHERE id = ?
    `).run(
      username || existingUser.username,
      age || existingUser.age,
      phone || existingUser.phone,
      address || existingUser.address,
      careLevel || existingUser.careLevel,
      avatar || existingUser.avatar,
      userId
    );

    const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    res.json({ success: true, message: '更新成功', user: updatedUser });
  } catch (error) {
    res.json({ success: false, message: '更新失败：' + error.message });
  }
});

router.get('/:id/orders', (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, s.name as serviceName, s.price, s.imageUrl, s.category
    FROM orders o
    JOIN services s ON o.serviceId = s.id
    WHERE o.userId = ?
    ORDER BY o.createdAt DESC
  `).all(req.params.id);
  res.json(orders);
});

router.get('/:id/favorites', (req, res) => {
  const favorites = db.prepare(`
    SELECT s.*
    FROM favorites f
    JOIN services s ON f.serviceId = s.id
    WHERE f.userId = ?
    ORDER BY f.createdAt DESC
  `).all(req.params.id);
  res.json(favorites);
});

router.get('/:id/reviews', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, s.name as serviceName
    FROM reviews r
    JOIN services s ON r.serviceId = s.id
    WHERE r.userId = ?
    ORDER BY r.createdAt DESC
  `).all(req.params.id);
  res.json(reviews);
});

module.exports = router;