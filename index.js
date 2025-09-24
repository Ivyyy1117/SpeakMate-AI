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
    timeout: 90000, 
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

//消毒函数：防止返回不符合json格式的文本
function sanitizeAndParse(str) {
  if (typeof str !== 'string') return null;

  // 去掉前后可能的多余引号
  str = str.trim();
  if ((str.startsWith('"') && str.endsWith('"')) ||
      (str.startsWith("'") && str.endsWith("'"))) {
    str = str.slice(1, -1);
  }

  // 替换换行符等
  str = str.replace(/\\n/g, '\n').replace(/\\"/g, '"');

  try {
    return JSON.parse(str);
  } catch (e) {
    console.error('JSON parse error:', e.message);
    console.error('Input string:', str);
    return null;
  }
}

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
    const raw = response.choices[0]?.message?.content;
    if (!raw) throw new Error("模型返回空内容");
    return sanitizeAndParse(raw);
    // const parsedResponse = JSON.parse(response.choices[0].message.content);
    // return parsedResponse;
  } catch (error) {
    console.error('Error calling AI:', error);
    throw new Error('AI service unavailable');
  }
}

// API路由：创建新知识树
app.post('/api/generate-tree', async (req, res) => {
  const { userPrompt, userId = 1 } = req.body; // 默认用户ID为1，实际应由前端提供
  if (!userPrompt) {
    return res.status(400).json({ error: "缺少 userPrompt 字段" });
  }
  try {
    // 让 AI 从自然语言中提取主题
    const extractPrompt = `用户说：“${userPrompt}”
请从中提取出用户想学习的主题，只返回主题名，不要解释。例如：机器学习`;

    const topicResponse = await client.chat.completions.create({
      model: "DeepSeek-V3",
      messages: [{ role: "user", content: extractPrompt }],
      temperature: 0,
    });

    const topic = topicResponse.choices[0].message.content.trim();

     // 1. 为根节点生成内容（主题介绍）
    const rootContentPrompt = `请为学习主题"${topic}"生成一个全面的介绍。
要求：
1. 提供300-500字的详细解释
2. 涵盖该主题的定义、重要性、应用领域
3. 直接返回纯文本内容，不要用JSON格式
4. 语言简洁明了，适合学习者理解

示例（如果主题是"机器学习"）：
机器学习是人工智能的核心分支，主要研究计算机如何模拟或实现人类的学习行为...`;

    let rootContent;

    try {
      const response = await client.chat.completions.create({
        model: "DeepSeek-V3",
        messages: [{ role: "user", content: rootContentPrompt }],
        temperature: 0.7,
      });

      const raw = response.choices?.[0]?.message?.content;
      if (!raw) throw new Error("模型返回空内容");

      // 直接当字符串用，别 JSON 解析
      rootContent = raw.trim();
    } catch (error) {
      console.error("生成 rootContent 失败:", error);
      throw new Error("AI 服务不可用");
    }


    // 1. 调用AI生成初始节点 (LD: 调试这个Prompt)
//     const prompt = `你是一个教学专家。请为“${topic}”生成一个系统性的学习路径大纲。
// 要求以严格的JSON格式输出：{ "nodes": [ {"label": "节点1", "description": "简介"}, ... ] }。
// 第一层提供3-5个最核心的节点。`;
//// 创建知识树 prompt
    const prompt = `你是教学专家。请为主题“${topic}”生成系统性学习路径大纲。
必须严格遵循：
1. 只返回一段可被 JSON.parse 直接解析的字符串，不得有任何解释、前言、markdown 代码块。
2. 固定格式：{"nodes":[{"label":"字符串","description":"字符串"},...]}
3. 第一层提供 3–5 个核心子节点，不要重复根主题。
4. 所有字符串内禁止出现未转义的换行、回车、制表；如需换行请用 \\n 替代。
5. 若返回内容不符合上述格式，将被视为错误回答。

示例（主题“线性代数”）：
{"nodes":[{"label":"矩阵基础","description":"介绍矩阵定义、运算规则"},{"label":"行列式","description":"几何意义与计算方法"},{"label":"特征值与特征向量","description":"核心概念及物理意义"}]}`
    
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
            'INSERT INTO knowledge_nodes (tree_id, label,content) VALUES (?, ?, ?)',
            [treeId, topic, rootContent],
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
          rootNode: {
            id: rootNodeId,
            label: topic,
            content: rootContent
          },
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
   const prompt = `作为教学专家，请为"${nodeLabel}"生成详细解释和子主题。

请严格按照以下JSON格式返回：
{
  "content": "${nodeLabel}是机器学习的一个重要分支，主要研究...",
  "children": [
    {"label": "分类算法", "description": "用于预测离散标签的算法"},
    {"label": "回归分析", "description": "用于预测连续值的算法"},
    {"label": "支持向量机", "description": "基于统计学习理论的分类方法"}
  ]
}

要求：
- content字段提供300字左右的详细解释
- children字段提供3-5个关键子主题
- 直接返回JSON，不要额外解释`;

    const aiResponse = await aiGenerateNodes(prompt);
    console.log('AI返回的原始内容:', aiResponse);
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

// API路由：获取特定知识树的完整节点结构
app.get('/api/tree/:treeId', (req, res) => {
  const { treeId } = req.params;

  db.all(
    `SELECT id, parent_id, label, content, is_learned, created_at
     FROM knowledge_nodes 
     WHERE tree_id = ? 
     ORDER BY parent_id IS NULL DESC, id ASC`,
    [treeId],
    (err, nodes) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // 获取树的基本信息
      db.get(
        `SELECT * FROM knowledge_trees WHERE id = ?`,
        [treeId],
        (err, tree) => {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          
          res.json({ 
            tree: tree,
            nodes: nodes,
            totalNodes: nodes.length
          });
        }
      );
    }
  );
});

// 启动服务器
app.listen(port, () => {
  console.log(`MindGraph Tutor server running at http://localhost:${port}`);
});