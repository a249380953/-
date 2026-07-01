import express from "express";
import cors from "cors";
import { LLMClient, Config, HeaderUtils, VideoGenerationClient } from "coze-coding-dev-sdk";
import type { Content } from "coze-coding-dev-sdk";

const app = express();
const port = process.env.PORT || 9091;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

app.get('/api/v1/health', (req, res) => {
  console.log('Health check success');
  res.status(200).json({ status: 'ok' });
});

// POST /api/v1/chat/stream
// SSE streaming chat endpoint
// Body: { messages: { role: 'system' | 'user' | 'assistant', content: string }[] }
app.post('/api/v1/chat/stream', async (req, res) => {
  const { messages } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: 'messages array is required' });
    return;
  }

  // Ensure there's at least one user message
  const hasUserMessage = messages.some((m: { role: string }) => m.role === 'user');
  if (!hasUserMessage) {
    res.status(400).json({ error: 'At least one user message is required' });
    return;
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, no-transform, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    const stream = client.stream(messages, {
      model: 'doubao-seed-2-0-mini-260215',
      temperature: 0.7,
    });

    for await (const chunk of stream) {
      if (chunk.content) {
        res.write(`data: ${JSON.stringify({ content: chunk.content.toString() })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('LLM streaming error:', error);
    res.write(`data: ${JSON.stringify({ error: 'AI service error, please try again later' })}\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();
  }
});

// POST /api/v1/screenplay/convert
// SSE streaming screenplay conversion endpoint
// Body: { text: string, style: 'movie' | 'tv' | 'stage' }
app.post('/api/v1/screenplay/convert', async (req, res) => {
  const { text, style = 'movie' } = req.body;

  if (!text || typeof text !== 'string' || text.trim().length === 0) {
    res.status(400).json({ error: 'text is required' });
    return;
  }

  const stylePrompts: Record<string, string> = {
    movie: '电影剧本',
    tv: '电视剧剧本',
    stage: '舞台剧剧本',
  };

  const styleName = stylePrompts[style] || '电影剧本';

  const systemPrompt = `你是一位专业的编剧，擅长将小说改编为${styleName}格式。

请将用户提供的小说内容转换为标准${styleName}格式，遵循以下规则：

1. **场景描述**：用【场景X：地点/时间】格式标注每个场景
2. **角色对白**：角色名居中，对白在下方，用引号包裹
3. **动作/表情**：用括号标注，如（微笑）、（转身离开）
4. **镜头语言**（仅电影/电视剧）：适当加入【特写】、【全景】、【闪回】等镜头提示
5. **旁白**：用「旁白：」标注
6. **保持原意**：忠实于原著情节，不添加新内容
7. **分场景**：根据情节自然分段，每段一个场景

输出格式示例：
━━━━━━━━━━━━━━━━━━━━
【场景一：咖啡馆/白天】

（李明坐在靠窗的位置，手中握着一杯咖啡，神情紧张）

「旁白：这是一个改变他命运的下午」

李明：（低声）你终于来了。

王芳：（推门而入，微笑）抱歉，路上堵车。
━━━━━━━━━━━━━━━━━━━━

请直接输出剧本内容，不要有多余解释。`;

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, no-transform, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  try {
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      { role: 'user' as const, content: `请将以下小说内容转换为${styleName}格式：\n\n${text}` },
    ];

    const stream = client.stream(messages, {
      model: 'doubao-seed-2-0-lite-260215',
      temperature: 0.7,
    });

    for await (const chunk of stream) {
      if (chunk.content) {
        res.write(`data: ${JSON.stringify({ content: chunk.content.toString() })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (error) {
    console.error('LLM streaming error:', error);
    res.write(`data: ${JSON.stringify({ error: 'AI service error, please try again later' })}\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();
  }
});

// POST /api/v1/video/generate
// Generate video from text prompt
// Body: { prompt: string, duration?: number, ratio?: string, imageUrl?: string }
app.post('/api/v1/video/generate', async (req, res) => {
  const { prompt, duration = 5, ratio = '16:9', imageUrl } = req.body;

  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    res.status(400).json({ error: 'prompt is required' });
    return;
  }

  try {
    const customHeaders = HeaderUtils.extractForwardHeaders(req.headers as Record<string, string>);
    const config = new Config();
    const client = new VideoGenerationClient(config, customHeaders);

    // Build content array
    const content: Content[] = [];

    // If imageUrl is provided, use image-to-video mode
    if (imageUrl) {
      content.push({
        type: 'image_url' as const,
        image_url: { url: imageUrl },
        role: 'first_frame' as const,
      });
    }

    // Add text prompt
    content.push({
      type: 'text' as const,
      text: prompt,
    });

    // Generate video
    const response = await client.videoGeneration(content, {
      model: 'doubao-seedance-1-5-pro-251215',
      duration: duration,
      ratio: ratio as '16:9' | '9:16' | '1:1',
      resolution: '720p',
    });

    if (response.videoUrl) {
      res.json({
        success: true,
        videoUrl: response.videoUrl,
        taskId: response.response.id,
      });
    } else {
      res.status(500).json({
        success: false,
        error: response.response.error_message || 'Video generation failed',
      });
    }
  } catch (error) {
    console.error('Video generation error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Video generation failed',
    });
  }
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}/`);
});
