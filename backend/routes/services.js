const express = require('express');
const router = express.Router();
const db = require('../database/init');

router.get('/', (req, res) => {
  const { category } = req.query;
  if (category) {
    const services = db.prepare('SELECT * FROM services WHERE category = ?').all(category);
    res.json(services);
  } else {
    const services = db.prepare('SELECT * FROM services').all();
    res.json(services);
  }
});

router.get('/categories', (req, res) => {
  const categories = db.prepare('SELECT DISTINCT category FROM services').all();
  res.json(categories.map(c => c.category));
});

router.get('/:id', (req, res) => {
  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(req.params.id);
  if (service) {
    const reviews = db.prepare(`
      SELECT r.*, u.username as userName
      FROM reviews r
      JOIN users u ON r.userId = u.id
      WHERE r.serviceId = ?
      ORDER BY r.createdAt DESC
    `).all(req.params.id);

    const avgRating = db.prepare('SELECT AVG(rating) as avgRating FROM reviews WHERE serviceId = ?').get(req.params.id);
    const reviewCount = db.prepare('SELECT COUNT(*) as count FROM reviews WHERE serviceId = ?').get(req.params.id);

    service.avgRating = avgRating.avgRating ? parseFloat(avgRating.avgRating).toFixed(1) : 0;
    service.reviewCount = reviewCount.count;
    service.reviews = reviews;
    service.features = service.features ? service.features.split('|') : [];

    res.json(service);
  } else {
    res.status(404).json({ message: '服务不存在' });
  }
});

router.post('/order', (req, res) => {
  const { userId, serviceId, appointmentDate, appointmentTime } = req.body;
  const service = db.prepare('SELECT * FROM services WHERE id = ?').get(serviceId);

  if (service) {
    try {
      const result = db.prepare(`
        INSERT INTO orders (userId, serviceId, serviceName, price, appointmentDate, appointmentTime, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(userId, serviceId, service.name, service.price, appointmentDate || null, appointmentTime || null, '待确认');

      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);
      res.json({ success: true, message: '预约成功', order });
    } catch (error) {
      res.json({ success: false, message: '预约失败：' + error.message });
    }
  } else {
    res.json({ success: false, message: '服务不存在' });
  }
});

router.get('/orders/:userId', (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, s.name as serviceName, s.price, s.imageUrl
    FROM orders o
    JOIN services s ON o.serviceId = s.id
    WHERE o.userId = ?
    ORDER BY o.createdAt DESC
  `).all(req.params.userId);
  res.json(orders);
});

router.post('/review', (req, res) => {
  const { userId, serviceId, rating, comment } = req.body;

  if (!rating || rating < 1 || rating > 5) {
    return res.json({ success: false, message: '评分必须在1-5之间' });
  }

  const existingReview = db.prepare('SELECT * FROM reviews WHERE userId = ? AND serviceId = ?').get(userId, serviceId);
  if (existingReview) {
    return res.json({ success: false, message: '您已对此服务进行过评价' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO reviews (userId, serviceId, rating, comment) VALUES (?, ?, ?, ?)'
    ).run(userId, serviceId, rating, comment || '');

    const review = db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
    res.json({ success: true, message: '评价成功', review });
  } catch (error) {
    res.json({ success: false, message: '评价失败：' + error.message });
  }
});

router.get('/reviews/:serviceId', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.username as userName
    FROM reviews r
    JOIN users u ON r.userId = u.id
    WHERE r.serviceId = ?
    ORDER BY r.createdAt DESC
  `).all(req.params.serviceId);
  res.json(reviews);
});

router.post('/favorite', (req, res) => {
  const { userId, serviceId } = req.body;

  const existing = db.prepare('SELECT * FROM favorites WHERE userId = ? AND serviceId = ?').get(userId, serviceId);
  if (existing) {
    return res.json({ success: false, message: '已收藏过此服务' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO favorites (userId, serviceId) VALUES (?, ?)'
    ).run(userId, serviceId);
    res.json({ success: true, message: '收藏成功' });
  } catch (error) {
    res.json({ success: false, message: '收藏失败：' + error.message });
  }
});

router.delete('/favorite/:userId/:serviceId', (req, res) => {
  const { userId, serviceId } = req.params;

  const result = db.prepare('DELETE FROM favorites WHERE userId = ? AND serviceId = ?').run(userId, serviceId);
  if (result.changes > 0) {
    res.json({ success: true, message: '已取消收藏' });
  } else {
    res.json({ success: false, message: '未找到收藏记录' });
  }
});

router.get('/favorites/:userId', (req, res) => {
  const favorites = db.prepare(`
    SELECT s.*, f.createdAt as favoritedAt
    FROM favorites f
    JOIN services s ON f.serviceId = s.id
    WHERE f.userId = ?
    ORDER BY f.createdAt DESC
  `).all(req.params.userId);
  res.json(favorites);
});

router.get('/favorites/check/:userId/:serviceId', (req, res) => {
  const { userId, serviceId } = req.params;
  const favorite = db.prepare('SELECT * FROM favorites WHERE userId = ? AND serviceId = ?').get(userId, serviceId);
  res.json({ isFavorite: !!favorite });
});

router.get('/orders', (req, res) => {
  const orders = db.prepare(`
    SELECT o.*, s.name as serviceName, u.username
    FROM orders o
    JOIN services s ON o.serviceId = s.id
    JOIN users u ON o.userId = u.id
    ORDER BY o.createdAt DESC
  `).all();
  res.json(orders);
});

router.put('/orders/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.json({ success: false, message: '状态不能为空' });
  }

  try {
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
    const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    res.json({ success: true, message: '状态更新成功', order });
  } catch (error) {
    res.json({ success: false, message: '更新失败：' + error.message });
  }
});

router.get('/reviews', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.username as userName, s.name as serviceName
    FROM reviews r
    JOIN users u ON r.userId = u.id
    JOIN services s ON r.serviceId = s.id
    ORDER BY r.createdAt DESC
  `).all();
  res.json(reviews);
});

module.exports = router;