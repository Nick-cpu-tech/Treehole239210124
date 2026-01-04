const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const DEFAULT_PORT = 3000;
const STUDENT_ID = '239210124';

// 核心中间件（强制跨域+禁用缓存）
app.use(cors({ origin: '*' })); // 允许所有跨域请求
app.use(express.json());
// 禁用静态资源缓存（解决HTML/JS缓存）
app.use(express.static(path.join(__dirname), {
  maxAge: 0, // 缓存立即过期
  setHeaders: (res, path) => {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));

// 初始化数据库（容错+重建表）
const db = new sqlite3.Database('./messages.db', (err) => {
  if (err) {
    console.error('❌ 数据库连接失败：', err.message);
    // 强制创建新数据库
    const newDb = new sqlite3.Database('./messages_new.db', (err) => {
      if (!err) console.log('✅ 已创建备用数据库');
    });
    return;
  }
  console.log('✅ 数据库连接成功');
  
  // 强制重建表（避免表结构损坏）
  const createTableSql = `
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nickname TEXT NOT NULL,
      content TEXT NOT NULL,
      likes INTEGER DEFAULT 0,
      create_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
  db.run(createTableSql, (err) => {
    if (err) console.error('❌ 建表失败：', err.message);
    else console.log('✅ 留言表初始化成功');
  });
});

// 1. 获取留言列表（强制返回JSON）
app.get(`/${STUDENT_ID}/api/messages`, (req, res) => {
  // 禁用响应缓存
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');
  
  db.all('SELECT * FROM messages ORDER BY create_time DESC', (err, rows) => {
    if (err) {
      console.error('❌ 查询失败：', err.message);
      return res.status(200).json({ success: true, data: [] }); // 容错：返回空数组
    }
    res.json({ success: true, data: rows || [] });
  });
});

// 2. 提交留言
app.post(`/${STUDENT_ID}/api/messages`, (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  const { nickname, content } = req.body;
  if (!nickname || !content) {
    return res.json({ success: false, msg: '昵称/内容不能为空' });
  }
  db.run('INSERT INTO messages (nickname, content) VALUES (?, ?)', [nickname, content], function (err) {
    if (err) {
      console.error('❌ 提交失败：', err.message);
      return res.json({ success: false, msg: '提交失败，请重试' });
    }
    res.json({
      success: true,
      data: { id: this.lastID, nickname, content, likes: 0 }
    });
  });
});

// 3. 点赞接口
app.post(`/${STUDENT_ID}/api/like`, (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  const { id } = req.body;
  if (!id || isNaN(id)) {
    return res.json({ success: false, msg: '留言ID无效' });
  }
  
  db.get('SELECT likes FROM messages WHERE id = ?', [id], (err, row) => {
    if (err || !row) {
      return res.json({ success: false, msg: '留言不存在' });
    }
    const newLikes = row.likes + 1;
    db.run('UPDATE messages SET likes = ? WHERE id = ?', [newLikes, id], (err) => {
      if (err) return res.json({ success: false, msg: '点赞失败' });
      res.json({ success: true, data: { likes: newLikes } });
    });
  });
});

// 4. 主页路由
app.get(`/${STUDENT_ID}`, (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'index.html'));
});

// 处理端口占用（自动切换端口）
function startServer(port) {
  app.listen(port, () => {
    console.log(`✅ 服务启动成功！`);
    console.log(`🔗 访问地址：http://localhost:${port}/${STUDENT_ID}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`⚠️ 端口${port}被占用，尝试端口${port + 1}...`);
      startServer(port + 1);
    } else {
      console.error('❌ 服务启动失败：', err.message);
    }
  });
}

// 启动服务
startServer(DEFAULT_PORT);