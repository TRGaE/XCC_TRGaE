const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'zhongzhouyanglao.db');
const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    age INTEGER,
    phone TEXT NOT NULL,
    address TEXT,
    careLevel TEXT DEFAULT '初级护理',
    avatar TEXT DEFAULT '',
    role TEXT DEFAULT 'user',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS services (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    category TEXT,
    imageUrl TEXT DEFAULT '',
    features TEXT DEFAULT '',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    serviceId INTEGER NOT NULL,
    serviceName TEXT,
    price REAL,
    appointmentDate TEXT,
    appointmentTime TEXT,
    status TEXT DEFAULT '待确认',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id),
    FOREIGN KEY (serviceId) REFERENCES services(id)
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    serviceId INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
    comment TEXT,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id),
    FOREIGN KEY (serviceId) REFERENCES services(id)
  );

  CREATE TABLE IF NOT EXISTS favorites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    serviceId INTEGER NOT NULL,
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES users(id),
    FOREIGN KEY (serviceId) REFERENCES services(id),
    UNIQUE(userId, serviceId)
  );

  CREATE TABLE IF NOT EXISTS consultations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    message TEXT NOT NULL,
    reply TEXT,
    status TEXT DEFAULT '待回复',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    repliedAt TEXT,
    FOREIGN KEY (userId) REFERENCES users(id)
  );
`);

try {
  db.exec('ALTER TABLE orders ADD COLUMN appointmentDate TEXT');
} catch (e) {}
try {
  db.exec('ALTER TABLE orders ADD COLUMN appointmentTime TEXT');
} catch (e) {}
try {
  db.exec('ALTER TABLE services ADD COLUMN imageUrl TEXT DEFAULT ""');
} catch (e) {}
try {
  db.exec('ALTER TABLE services ADD COLUMN features TEXT DEFAULT ""');
} catch (e) {}
try {
  db.exec('ALTER TABLE users ADD COLUMN avatar TEXT DEFAULT ""');
} catch (e) {}
try {
  db.exec('ALTER TABLE users ADD COLUMN password TEXT DEFAULT ""');
} catch (e) {}
try {
  db.exec('ALTER TABLE users ADD COLUMN role TEXT DEFAULT "user"');
} catch (e) {}

const initServices = [
  {
    name: '居家护理',
    description: '专业护理人员上门服务，提供日常生活照料，包括起居饮食、卫生清洁、服药提醒等全方位护理。我们经验丰富的护理员将根据每位老人的具体情况，制定个性化的护理方案。',
    price: 150,
    category: '护理服务',
    imageUrl: 'https://img.icons8.com/fluency/96/hand-with-a-heart.png',
    features: '24小时响应|专业护理团队|个性化方案|定期健康监测'
  },
  {
    name: '康复理疗',
    description: '针对老年病康复的专业理疗服务，包括物理治疗、作业治疗、言语治疗等。我们的康复师会根据老人的身体状况制定科学的康复计划，帮助恢复生活自理能力。',
    price: 200,
    category: '医疗服务',
    imageUrl: 'https://img.icons8.com/fluency/96/medical-heart.png',
    features: '专业康复师|先进设备|个性化方案|进度跟踪'
  },
  {
    name: '营养膳食',
    description: '根据老人的健康状况、口味偏好和营养需求，由专业营养师定制膳食方案。我们提供每日三餐配送服务，确保老人摄入均衡营养。',
    price: 60,
    category: '生活服务',
    imageUrl: 'https://img.icons8.com/fluency/96/ingredients.png',
    features: '营养师定制|食材新鲜|配送上门|多种选择'
  },
  {
    name: '精神慰藉',
    description: '专业心理咨询师提供陪伴和心理疏导服务，帮助老人缓解孤独感、焦虑等情绪问题。我们还提供认知训练活动，维护老人心理健康。',
    price: 100,
    category: '心理服务',
    imageUrl: 'https://img.icons8.com/fluency/96/like.png',
    features: '专业咨询师|情绪疏导|认知训练|社交活动'
  },
  {
    name: '健康体检',
    description: '定期全面的健康检查，包括血压、血糖、心电图等基础检查，以及个性化深度检查。体检后提供详细报告解读和健康建议。',
    price: 300,
    category: '医疗服务',
    imageUrl: 'https://img.icons8.com/fluency/96/stethoscope.png',
    features: '全面检查|报告解读|健康建议|定期跟踪'
  },
  {
    name: '家政服务',
    description: '专业的家政服务，包括家居清洁、衣物清洗、房间整理等。我们的家政人员经过专业培训，确保为老人创造一个整洁舒适的生活环境。',
    price: 80,
    category: '生活服务',
    imageUrl: 'https://img.icons8.com/fluency/96/cleaning.png',
    features: '专业家政员|深度清洁|安全第一|按时服务'
  }
];

const existingServices = db.prepare('SELECT COUNT(*) as count FROM services').get();
if (existingServices.count === 0) {
  const insertService = db.prepare(
    'INSERT INTO services (name, description, price, category, imageUrl, features) VALUES (?, ?, ?, ?, ?, ?)'
  );
  initServices.forEach(service => {
    insertService.run(service.name, service.description, service.price, service.category, service.imageUrl, service.features);
  });
}

const bcrypt = require('bcryptjs');

const adminExists = db.prepare('SELECT COUNT(*) as count FROM users WHERE username = ?').get('admin');
if (adminExists.count === 0) {
  const hashedPassword = bcrypt.hashSync('332451', 10);
  db.prepare('INSERT INTO users (username, password, phone, role, createdAt) VALUES (?, ?, ?, ?, ?)')
    .run('admin', hashedPassword, '13800000000', 'admin', new Date().toISOString());
  console.log('默认管理员账户已创建：admin / 332451');
}

const testUserExists = db.prepare('SELECT COUNT(*) as count FROM users WHERE username = ?').get('testuser');
if (testUserExists.count === 0) {
  const hashedPassword = bcrypt.hashSync('123456', 10);
  db.prepare('INSERT INTO users (username, password, age, phone, address, careLevel, role, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run('testuser', hashedPassword, 65, '13800138001', '测试地址', '初级护理', 'user', new Date().toISOString());
  console.log('测试用户已创建：testuser / 123456');
}

const existingConsultations = db.prepare('SELECT COUNT(*) as count FROM consultations').get();
if (existingConsultations.count === 0) {
  const testUserId = db.prepare('SELECT id FROM users WHERE username = ?').get('testuser').id;
  const insertConsultation = db.prepare(
    'INSERT INTO consultations (userId, name, phone, message, reply, status, createdAt, repliedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  insertConsultation.run(testUserId, '张先生', '13800138001', '您好，我想咨询一下居家护理服务的具体内容，请问护理人员是否有相关资质证书？', '您好！我们的护理人员都持有专业的护理资格证书，并且经过严格的岗前培训。居家护理服务包括日常生活照料、卫生清洁、服药提醒等，我们会根据老人的具体情况制定个性化护理方案。如有需要，欢迎随时拨打服务热线咨询详情。', '已回复', '2024-01-15 10:30:00', '2024-01-15 11:20:00');
  insertConsultation.run(testUserId, '李女士', '13900139002', '康复理疗服务可以上门吗？我父亲行动不便，不方便出门。', '您好！我们的康复理疗服务支持上门服务。康复师会携带必要的设备前往老人家中进行治疗。请放心，我们的康复师都具备专业资质，会根据老人的身体状况制定科学的康复计划。', '已回复', '2024-01-16 14:00:00', '2024-01-16 15:30:00');
  insertConsultation.run(null, '王阿姨', '13700137003', '请问营养膳食服务包含哪些内容？可以根据老人的口味定制吗？', '', '待回复', '2024-01-17 09:15:00', null);
}

module.exports = db;