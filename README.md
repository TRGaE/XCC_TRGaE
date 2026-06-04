# 智慧养老服务系统

这是一个智慧养老服务管理系统，提供全方位的养老服务解决方案。

## 功能特点

- **服务项目**：提供多种养老服务，包括护理服务、医疗服务、生活服务、心理服务等
- **活动中心**：丰富的老人活动和社交活动
- **健康监测**：健康数据管理和监测
- **咨询预约**：在线咨询服务预约
- **用户管理**：完善的用户注册和登录系统
- **管理员后台**：后台管理系统

## 技术栈

### 后端
- Node.js
- Express
- SQLite (better-sqlite3)
- bcryptjs (密码加密)

### 前端
- HTML5
- CSS3
- JavaScript
- RESTful API

## 安装和使用

### 1. 安装依赖

```bash
cd backend
npm install
```

### 2. 启动后端服务

```bash
cd backend
npm start
```

服务将在 http://localhost:8081 运行

### 3. 访问前端

直接在浏览器中打开 `frontend/index.html` 文件即可

## 默认账户

- **管理员账户**
  - 用户名：admin
  - 密码：332451

- **测试用户**
  - 用户名：testuser
  - 密码：123456

## 项目结构

```
XCC_TRGaE/
├── backend/
│   ├── database/
│   │   └── init.js          # 数据库初始化
│   ├── routes/
│   │   ├── services.js      # 服务相关路由
│   │   ├── users.js          # 用户相关路由
│   │   ├── consultations.js  # 咨询相关路由
│   │   └── ai.js             # AI聊天路由
│   ├── server.js             # 服务器入口
│   └── package.json
├── frontend/
│   ├── index.html            # 首页
│   ├── services.html         # 服务项目页
│   ├── activities.html       # 活动中心页
│   ├── health.html           # 健康监测页
│   ├── admin.html            # 管理员后台
│   ├── script.js             # 前端脚本
│   └── styles.css            # 样式文件
└── README.md
```

## 主要功能

### 服务预约
用户可以浏览和预约各类养老服务

### 活动管理
查看和参与各类老人活动

### 健康监测
记录和查看健康数据

### 在线咨询
提交咨询问题，获取专业解答

### 用户中心
管理个人信息、订单、收藏等

## 许可证

MIT License

## 作者

XCC Team
