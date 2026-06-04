const express = require('express');
const router = express.Router();
const db = require('../database/init');

router.get('/', (req, res) => {
  const { userId } = req.query;
  if (userId) {
    const messages = db.prepare(`
      SELECT c.*, u.username as userName
      FROM consultations c
      LEFT JOIN users u ON c.userId = u.id
      WHERE c.userId = ?
      ORDER BY c.createdAt DESC
    `).all(userId);
    res.json(messages);
  } else {
    const messages = db.prepare(`
      SELECT c.*, u.username as userName
      FROM consultations c
      LEFT JOIN users u ON c.userId = u.id
      ORDER BY c.createdAt DESC
    `).all();
    res.json(messages);
  }
});

router.post('/', (req, res) => {
  const { userId, name, phone, message } = req.body;

  if (!name || !phone || !message) {
    return res.json({ success: false, message: '请填写完整信息' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO consultations (userId, name, phone, message, status) VALUES (?, ?, ?, ?, ?)'
    ).run(userId || null, name, phone, message, '待回复');

    const newConsult = db.prepare('SELECT * FROM consultations WHERE id = ?').get(result.lastInsertRowid);
    res.json({ success: true, message: '咨询提交成功，我们会尽快回复您！', consultation: newConsult });
  } catch (error) {
    res.json({ success: false, message: '提交失败：' + error.message });
  }
});

router.put('/:id/reply', (req, res) => {
  const { id } = req.params;
  const { reply } = req.body;

  if (!reply) {
    return res.json({ success: false, message: '回复内容不能为空' });
  }

  try {
    db.prepare('UPDATE consultations SET reply = ?, status = ?, repliedAt = CURRENT_TIMESTAMP WHERE id = ?')
      .run(reply, '已回复', id);

    const updatedConsult = db.prepare('SELECT * FROM consultations WHERE id = ?').get(id);
    res.json({ success: true, message: '回复成功', consultation: updatedConsult });
  } catch (error) {
    res.json({ success: false, message: '回复失败：' + error.message });
  }
});

router.get('/:id', (req, res) => {
  const consult = db.prepare(`
    SELECT c.*, u.username as userName
    FROM consultations c
    LEFT JOIN users u ON c.userId = u.id
    WHERE c.id = ?
  `).get(req.params.id);

  if (consult) {
    res.json(consult);
  } else {
    res.status(404).json({ message: '咨询记录不存在' });
  }
});

module.exports = router;