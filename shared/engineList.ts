// AI引擎清单（元数据）
import type { EngineInfo } from './types';

export const ENGINES: EngineInfo[] = [
  {
    id: 'pikafish',
    name: 'Pikafish',
    type: 'engine',
    description: '象棋专用引擎 · UCI协议 · 最强',
    brandColor: '#d4a017',
    initial: '鱼',
  },
  {
    id: 'gpt4o',
    name: 'GPT-4o',
    type: 'llm',
    description: 'OpenAI · 通用大模型 · 多模态推理',
    brandColor: '#10a37f',
    initial: 'G',
  },
  {
    id: 'claude',
    name: 'Claude',
    type: 'llm',
    description: 'Anthropic · 长链推理 · 擅长分析',
    brandColor: '#d97757',
    initial: 'C',
  },
  {
    id: 'grok',
    name: 'Grok',
    type: 'llm',
    description: 'xAI · 实时风格 · 直率表达',
    brandColor: '#e7e7e7',
    initial: 'X',
  },
  {
    id: 'doubao',
    name: '豆包',
    type: 'llm',
    description: '字节火山方舟 · 中文母语优势',
    brandColor: '#3d8a6e',
    initial: '豆',
  },
  {
    id: 'qwen',
    name: '通义千问',
    type: 'llm',
    description: '阿里DashScope · 中文棋理精通',
    brandColor: '#615ced',
    initial: 'Q',
  },
];

export const ENGINE_MAP: Record<string, EngineInfo> = Object.fromEntries(
  ENGINES.map((e) => [e.id, e]),
);

// 各引擎默认模型与API端点
export const ENGINE_DEFAULTS: Record<
  string,
  { model: string; endpoint: string; brandLabel: string }
> = {
  pikafish: {
    model: 'pikafish',
    endpoint: 'local',
    brandLabel: 'Pikafish (UCI)',
  },
  gpt4o: {
    model: 'gpt-4o',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    brandLabel: 'OpenAI',
  },
  claude: {
    model: 'claude-3-5-sonnet-20241022',
    endpoint: 'https://api.anthropic.com/v1/messages',
    brandLabel: 'Anthropic',
  },
  grok: {
    model: 'grok-2-latest',
    endpoint: 'https://api.x.ai/v1/chat/completions',
    brandLabel: 'xAI',
  },
  doubao: {
    model: 'doubao-pro-32k',
    endpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
    brandLabel: '火山方舟',
  },
  qwen: {
    model: 'qwen-plus',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    brandLabel: 'DashScope',
  },
};
