const express = require('express');
const router = express.Router();

router.use('/users', require('./users'));
router.use('/services', require('./services'));
router.use('/ai', require('./ai'));
router.use('/consultations', require('./consultations'));

router.get('/', (req, res) => {
  res.json({ message: '中州养老项目 API 服务运行中' });
});

module.exports = router;