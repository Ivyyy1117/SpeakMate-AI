require('dotenv').config(); // 读取.env文件
const express = require('express');
const OpenAI = require('openai');
const cors = require('cors');

const app = express();
app.use(cors()); // 启用CORS
app.use(express.json()); // 解析JSON请求体

// 配置DeepSeek客户端
const client = new OpenAI({
  apiKey: process.env.DEEPSEEK_API_KEY, // 从环境变量读取key
  baseURL: "https://api.deepseek.com", // 关键！指向DeepSeek
});

// ...你之前的Hello World代码先保留






// 1. 引入 express（前提：你已 npm i express）


// 2. 写一条测试路由
app.get('/', (req, res) => res.send('Hello from Node.js!'));



// 这个接口用来处理聊天
app.post('/v1/chat', async (req, res) => {
  try {
    const { message, level } = req.body; // 从前端获取用户输入和级别

    // 1. 构造请求给“对话AI”的配置
    const dialoguePayload = {
      model: "deepseek-chat",
      messages: [
        { role: "system", content: "你是一个友好的英语对话伙伴，只聊天不纠正。用户说：" + message },
        { role: "user", content: message }
      ],
      stream: false,
    };

    // 2. 构造请求给“分析AI”的配置
    const analysisPayload = {
      model: "deepseek-chat",
      messages: [
        { role: "system", content: "你是一个严格老师。请分析以下句子中的错误并提供更地道的表达，必须用JSON输出: { errors: [], better_expressions: [] }。用户说：" + message },
        { role: "user", content: message }
      ],
      response_format: { type: "json_object" }, // 强制JSON输出！
      stream: false,
    };

    // 3. 【最核心代码】并行发送两个请求！
    const [dialogueResponse, analysisResponse] = await Promise.all([
      client.chat.completions.create(dialoguePayload),
      client.chat.completions.create(analysisPayload)
    ]);

    // 4. 从响应中提取结果
    const aiReply = dialogueResponse.choices[0].message.content;
    // 分析结果已经是JSON字符串了，我们把它解析成对象
    const analysisResult = JSON.parse(analysisResponse.choices[0].message.content);

    // 5. 组合结果，返回给前端
    res.json({
      reply: aiReply,
      analysis: analysisResult
    });

  } catch (error) {
    console.error('出错啦：', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});





// 3. 监听端口，让进程持续运行
app.listen(3000, () => {
  console.log('Server is running at http://localhost:3000');
});