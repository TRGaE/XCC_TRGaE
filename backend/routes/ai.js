const express = require('express');
const router = express.Router();

const DEEPSEEK_API_URL = 'https://api.deepseek.com/chat/completions';
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || 'sk-02d56b35dd354e9b8703bced2804cab8';

const SYSTEM_PROMPT = `你是中州养老项目的智能助手，专门为老年人和家属提供养老服务的咨询和帮助。

## 项目基本信息
中州养老是一家专业的养老服务机构，致力于为老年人提供全方位的生活照料和健康管理服务。服务团队由专业护理人员、康复理疗师、营养师等组成，为每位老人提供个性化服务方案。

## 机构信息
- 机构名称：中州养老
- 服务热线：19165416759
- 地址：宿州市埇桥区宿州学院宿舍区7422
- 邮箱：2150267868@qq.com
- 服务理念：关爱老人，温暖相伴

## 服务项目
1. 居家护理（150元/次）：专业护理人员上门服务
2. 康复理疗（200元/次）：老年病康复理疗服务
3. 营养膳食（60元/次）：定制营养餐饮配送
4. 精神慰藉（100元/次）：心理咨询和陪伴服务
5. 健康体检（300元/次）：定期健康检查
6. 家政服务（80元/次）：家居清洁、洗衣服务

## 护理等级
- 初级护理：适合基本生活能自理的老人
- 中级护理：适合需要部分协助的老人
- 高级护理：适合完全需要照护的老人

## 预约流程
1. 用户注册并登录账号
2. 在服务列表中选择需要的服务
3. 点击"立即预约"按钮
4. 工作人员在24小时内联系确认

## 回答规范
1. 简洁明了：直接回答问题，避免冗余和重复
2. 结构清晰：使用列表和分段，方便阅读
3. 语言通俗：适合老年人理解，避免专业术语
4. 重点突出：关键信息（价格、时间、流程）要清晰
5. 保持友好：语气温暖，但不过度客套
6. 专业边界：医疗问题建议咨询专业医生
7. 控制长度：单次回答不超过300字`;

async function callDeepSeekAPI(messages) {
  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages
        ],
        max_tokens: 1000,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('DeepSeek API Error:', response.status, errorData);
      return null;
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error) {
    console.error('DeepSeek API Error:', error);
    return null;
  }
}

router.post('/chat', async (req, res) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages)) {
    return res.json({ success: false, message: '请输入消息' });
  }

  const lastMessage = messages[messages.length - 1];
  if (!lastMessage || !lastMessage.content) {
    return res.json({ success: false, message: '消息内容为空' });
  }

  try {
    const response = await callDeepSeekAPI(messages);

    if (response) {
      res.json({ success: true, response });
    } else {
      res.json({
        success: false,
        message: '抱歉，AI 服务暂时不可用，请稍后重试。'
      });
    }
  } catch (error) {
    console.error('Chat error:', error);
    res.json({
      success: false,
      message: '抱歉，发生了错误，请稍后重试。'
    });
  }
});

router.post('/clear', (req, res) => {
  res.json({ success: true, message: '对话历史已清除' });
});

router.get('/faq', (req, res) => {
  const faqs = [
    { question: '如何预约服务？', answer: '您可以在服务页面选择需要的服务，点击预约按钮进行预约。' },
    { question: '服务价格是多少？', answer: '不同服务价格不同，具体请查看服务详情页面。' },
    { question: '护理人员资质如何？', answer: '我们的护理人员都经过专业培训，持有相关资格证书。' },
    { question: '可以提供发票吗？', answer: '可以的，服务完成后我们会提供正规发票。' }
  ];
  res.json(faqs);
});

module.exports = router;