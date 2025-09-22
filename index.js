// server/index.js
require('dotenv').config();   //读env文件//require是调用包
const express = require('express');  //创建express对象
const cors = require('cors');    //创建cors对象
const sqlite3 = require('sqlite3').verbose();
const { OpenAI } = require('openai');

const app = express();
const port = process.env.PORT || 3000;

// 初始化 OpenAI 客户端 (配置DeepSeek)
const client = new OpenAI({
    // baseURL: "https://api.deepseek.com",
    baseURL: "https://ai.gitee.com/v1",
    apiKey:process.env.DEEPSEEK_API_KEY ,
    defaultHeaders: {"X-Failover-Enabled":"true"},
});

// 中间件
app.use(cors());
app.use(express.json());

// 初始化 SQLite 数据库
const db = new sqlite3.Database('database.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database.');
    // 创建表（如果不存在）
    db.run(`CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      email TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS knowledge_trees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      root_topic TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS knowledge_nodes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tree_id INTEGER,
      parent_id INTEGER,
      label TEXT,
      content TEXT,
      is_learned BOOLEAN DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tree_id) REFERENCES knowledge_trees (id),
      FOREIGN KEY (parent_id) REFERENCES knowledge_nodes (id)
    )`);
  }
});

// 通用函数：调用AI生成内容 (LD同学需要重点调试这里面的Prompt)
async function aiGenerateNodes(prompt) {
  try {
    const response = await client.chat.completions.create({
      // model: "deepseek-chat",
      model: "DeepSeek-V3",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });

    const parsedResponse = JSON.parse(response.choices[0].message.content);
    return parsedResponse;
  } catch (error) {
    console.error('Error calling AI:', error);
    throw new Error('AI service unavailable');
  }
}

// API路由：创建新知识树
app.post('/api/generate-tree', async (req, res) => {
  const { topic, userId = 1 } = req.body; // 默认用户ID为1，实际应由前端提供

  try {
    // 1. 调用AI生成初始节点 (LD: 调试这个Prompt)
//     const prompt = `你是一个教学专家。请为“${topic}”生成一个系统性的学习路径大纲。
// 要求以严格的JSON格式输出：{ "nodes": [ {"label": "节点1", "description": "简介"}, ... ] }。
// 第一层提供3-5个最核心的节点。`;
//// 创建知识树 prompt
    const prompt = `你是教学专家。请为“${topic}”生成一个系统性的学习路径大纲。
    要求：
    1. 返回合法 JSON，不要任何解释、不要 Markdown 代码块。
    2. 格式：{"nodes":[{"label":"节点1","description":"简介"},...]}
    3. 第一层提供 3–5 个核心节点。`;
    
    const aiResponse = await aiGenerateNodes(prompt);
    const firstLevelNodes = aiResponse.nodes || [];

    // 2. 存入数据库
    return db.run(
      'INSERT INTO knowledge_trees (user_id, root_topic) VALUES (?, ?)',
      [userId, topic],
      async function(err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        const treeId = this.lastID;

        // 插入根节点
        const rootNodeId = await new Promise((resolve, reject) => {
          db.run(
            'INSERT INTO knowledge_nodes (tree_id, label) VALUES (?, ?)',
            [treeId, topic],
            function(err) { err ? reject(err) : resolve(this.lastID); }
          );
        });

        // 插入AI生成的第一层节点
        for (const node of firstLevelNodes) {
          await new Promise((resolve, reject) => {
            db.run(
              `INSERT INTO knowledge_nodes (tree_id, parent_id, label, content) 
               VALUES (?, ?, ?, ?)`,
              [treeId, rootNodeId, node.label, node.description || ''],
              (err) => { err ? reject(err) : resolve(); }
            );
          });
        }

        // 3. 返回给前端
        res.json({ 
          success: true, 
          treeId: treeId,
          nodes: firstLevelNodes 
        });
      }
    );

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API路由：扩展节点
app.post('/api/expand-node', async (req, res) => {
  const { nodeId, nodeLabel, treeId } = req.body;

  try {
    // 1. 调用AI生成子节点和内容 (LD: 调试这个Prompt)
//     const prompt = `你是一位导师。请详细解释“${nodeLabel}”这个概念。
// 要求以严格的JSON格式输出：{
//   "content": "详细的解释...",
//   "children": [ {"label": "子节点1", "description": "简介"}, ... ]
// }。提供3-5个关键子节点。`;
// 扩展节点 prompt
    const prompt = `你是导师。请详细解释“${nodeLabel}”概念。
    要求：
    1. 返回合法 JSON，不要任何解释、不要 Markdown 代码块。
    2. 格式：{"content":"详细解释...","children":[{"label":"子节点1","description":"简介"},...]}
    3. 提供 3–5 个关键子节点。`;

    const aiResponse = await aiGenerateNodes(prompt);
    const { content, children = [] } = aiResponse;

    // 2. 更新数据库：设置当前节点内容
    await new Promise((resolve, reject) => {
      db.run(
        'UPDATE knowledge_nodes SET content = ? WHERE id = ?',
        [content, nodeId],
        (err) => { err ? reject(err) : resolve(); }
      );
    });

    // 3. 插入子节点
    const childNodeIds = [];
    for (const child of children) {
      const newId = await new Promise((resolve, reject) => {
        db.run(
          `INSERT INTO knowledge_nodes (tree_id, parent_id, label, content) 
           VALUES (?, ?, ?, ?)`,
          [treeId, nodeId, child.label, child.description || ''],
          function(err) { err ? reject(err) : resolve(this.lastID); }
        );
      });
      childNodeIds.push(newId);
    }

    // 4. 返回结果
    res.json({
      success: true,
      content: content,
      children: children
    });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// API路由：获取用户的知识树
app.get('/api/my-trees/:userId', (req, res) => {
  const { userId } = req.params;

  db.all(
    `SELECT kt.*, 
            (SELECT COUNT(*) FROM knowledge_nodes WHERE tree_id = kt.id) as node_count
     FROM knowledge_trees kt 
     WHERE user_id = ? 
     ORDER BY created_at DESC`,
    [userId],
    (err, trees) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ trees });
    }
  );
});

// 启动服务器
app.listen(port, () => {
  console.log(`MindGraph Tutor server running at http://localhost:${port}`);
});