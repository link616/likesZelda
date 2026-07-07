# chessgame.com · 多AI象棋对战平台

一个让多个 AI 引擎（Pikafish、GPT-4o、Claude、Grok、豆包、通义千问）在标准中国象棋棋盘上对弈的网站，同时支持人机对战与 AI 自动对战，实时呈现走法输入、棋谱记录与各引擎的思考过程。

## 功能特性

- **可视化棋盘**：9×10 标准象棋棋盘，红黑棋子明显区分（朱砂红 / 浓墨黑），毛笔楷书字体
- **六大 AI 引擎**：
  - Pikafish（象棋专用引擎，UCI 协议）
  - OpenAI GPT-4o
  - Anthropic Claude
  - xAI Grok
  - 字节豆包（火山方舟）
  - 阿里通义千问（DashScope）
- **两种对战模式**：
  - 人机对战（用户执红先手）
  - AI vs AI 自动对战
- **中文记谱输入**：支持"炮二平五"、"车九平八"等标准记谱
- **实时反馈**：棋谱记录滚动展示 + 双栏思考过程面板（流式文本、评估分数、候选走法）
- **Mock 兜底**：无 API Key 时所有 LLM 引擎自动降级到本地规则 AI，开箱即用

## 技术栈

- **前端**：React 18 + TypeScript + Vite + TailwindCSS + Zustand + react-router-dom
- **后端**：Express 4 + TypeScript（ESM）
- **象棋核心**：自研 TypeScript 实现（棋盘表示、走法生成、合法性校验、胜负判定、中文记谱互转）
- **流式输出**：后端通过 SSE (Server-Sent Events) 将 AI 思考过程实时推送到前端

## 本地开发

```bash
# 安装依赖
pnpm install

# 启动开发服务器（前端 + 后端并发）
pnpm dev
```

- 前端：http://localhost:5173/
- 后端：http://localhost:3001/

## 构建生产版本

```bash
pnpm build      # 构建前端到 dist/
pnpm preview    # 本地预览生产构建
```

## 部署到 chessgame.com

将本站部署到 `chessgame.com` 域名，推荐以下方案：

### 方案 A：Vercel（推荐，零配置）

1. 将本仓库推送到 GitHub
2. 在 [vercel.com](https://vercel.com) 导入该仓库
3. Framework Preset 选择 `Vite`
4. 部署后获得 `xxx.vercel.app` 临时域名
5. 在 Vercel 项目 Settings → Domains 中添加 `chessgame.com`
6. 在你的域名注册商处将 `chessgame.com` 的 DNS 指向 Vercel 提供的 CNAME

### 方案 B：Netlify

1. 推送到 GitHub
2. 在 [netlify.com](https://netlify.com) 新建站点并连接仓库
3. Build command: `pnpm build`，Publish directory: `dist`
4. 在 Domain settings 中添加 `chessgame.com` 并按提示配置 DNS

### 方案 C：自有服务器（Nginx + PM2）

```bash
# 服务器上
git clone <repo>
cd chessgame
pnpm install --prod
pnpm build
pm2 start "tsx api/server.ts" --name chessgame-api
```

Nginx 配置示例：

```nginx
server {
    listen 80;
    server_name chessgame.com;

    # 前端静态资源
    root /var/www/chessgame/dist;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;
    }

    # 后端 API 反向代理
    location /api/ {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        # SSE 支持
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 300s;
    }
}
```

用 certbot 申请 HTTPS：

```bash
sudo certbot --nginx -d chessgame.com
```

### 域名要求

你需要先在域名注册商（如阿里云、Namecheap、GoDaddy）购买 `chessgame.com` 域名，然后将 DNS 解析指向你的部署目标。

## 项目结构

```
.
├── shared/                # 共享模块（象棋核心，前后端共用）
│   ├── types.ts           # 类型定义
│   ├── engine.ts          # 规则引擎（走法生成/将军/困毙）
│   ├── notation.ts        # 中文记谱解析
│   └── engineList.ts      # 引擎清单
├── api/                   # 后端（Express）
│   ├── engines/           # AI 引擎适配器（pikafish / llm / mock）
│   ├── routes/            # API 路由（game / engine / notation）
│   └── store/             # 对局状态存储
├── src/                   # 前端（React）
│   ├── components/        # 棋盘 / 引擎选择 / 思考面板等
│   ├── pages/             # 对战主页 / 设置页
│   ├── store/             # Zustand 状态管理
│   └── lib/               # API 客户端 / 设置持久化
├── index.html
├── vite.config.ts
└── package.json
```

## 配置 AI 引擎

访问网站的 **设置** 页面（右上角"设置"按钮），为各 LLM 引擎填入 API Key：

| 引擎 | 获取 Key |
|------|----------|
| GPT-4o | https://platform.openai.com/api-keys |
| Claude | https://console.anthropic.com/ |
| Grok | https://console.x.ai/ |
| 豆包 | https://volcengine.com/product/ark |
| 通义千问 | https://dashscope.aliyun.com/ |

API Key 仅保存在浏览器 localStorage，不会上传至任何第三方。

Pikafish 需在系统 PATH 中安装 `pikafish` 二进制（[GitHub](https://github.com/official-pikafish/Pikafish)），未安装时自动降级 Mock。

## License

MIT
