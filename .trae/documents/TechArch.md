# 多AI象棋对战平台 - 技术架构文档

## 1. 架构设计

```mermaid
flowchart LR
    subgraph Frontend["前端 (React + Vite)"]
        UI["棋盘UI"]
        MoveInput["走法输入"]
        Panel["棋谱/思考面板"]
        Settings["设置页"]
    end
    subgraph Backend["后端 (Express)"]
        ApiRoutes["API路由"]
        EngineMgr["引擎管理器"]
        Notation["中文记谱解析"]
        Rules["象棋规则引擎"]
    end
    subgraph Engines["AI引擎层"]
        Pikafish["Pikafish (UCI)"]
        OpenAI["OpenAI API"]
        Anthropic["Anthropic API"]
        XAI["xAI API"]
        Volcano["火山方舟API"]
        DashScope["DashScope API"]
        Mock["Mock规则AI"]
    end
    UI --> ApiRoutes
    MoveInput --> ApiRoutes
    ApiRoutes --> EngineMgr
    ApiRoutes --> Rules
    ApiRoutes --> Notation
    EngineMgr --> Pikafish
    EngineMgr --> OpenAI
    EngineMgr --> Anthropic
    EngineMgr --> XAI
    EngineMgr --> Volcano
    EngineMgr --> DashScope
    EngineMgr --> Mock
    EngineMgr -->|流式| Panel
    Rules --> UI
    Notation --> Panel
```

## 2. 技术说明

- **前端**: React 18 + TypeScript + Vite + TailwindCSS 3 + Zustand（状态管理）+ react-router-dom
- **后端**: Express 4 + TypeScript（ESM）+ node-fetch（兼容LLM API调用）
- **象棋核心**: 自研 TypeScript 实现（棋盘表示、走法生成、合法性校验、胜负判定、中文记谱互转）
- **AI引擎**: 
  - Pikafish: 通过子进程调用 UCI 协议（若本机未安装则降级为 Mock）
  - 5家LLM: 通过各自官方 REST API 调用，统一 prompt 模板
  - Mock: 内置启发式评估函数 + 模拟思考文本
- **数据存储**: localStorage 保存 API Key 与设置，无数据库
- **流式输出**: 后端通过 SSE (Server-Sent Events) 将AI思考过程实时推送到前端

## 3. 路由定义

### 3.1 前端路由

| 路由 | 用途 |
|------|------|
| `/` | 对战主页面（棋盘+面板） |
| `/settings` | 引擎API Key与参数设置 |

### 3.2 后端 API

| 方法 | 路径 | 用途 |
|------|------|------|
| POST | `/api/move` | 提交走法（人机对战用户走子或AI对战单步） |
| POST | `/api/engine/think` | 调用指定AI引擎思考（SSE 流式返回思考过程 + 最终走法） |
| POST | `/api/notation/parse` | 解析中文记谱（如"炮二平五"）为坐标走法 |
| POST | `/api/notation/format` | 坐标走法转中文记谱 |
| GET  | `/api/engines` | 列出所有可用引擎及其状态 |
| GET  | `/api/state` | 获取当前对局状态（棋盘、棋谱、当前轮次） |
| POST | `/api/reset` | 重置对局 |
| POST | `/api/undo` | 悔棋 |

## 4. API 定义

### 4.1 核心数据类型

```typescript
// shared/types.ts

// 棋子类型
type PieceType = 'king' | 'advisor' | 'elephant' | 'horse' | 'chariot' | 'cannon' | 'pawn';
// 阵营
type Side = 'red' | 'black';

interface Piece {
  id: string;
  type: PieceType;
  side: Side;
}

// 棋盘：10行×9列，board[row][col]，row 0为黑方底线，row 9为红方底线
type Board = (Piece | null)[][];

// 坐标走法
interface Move {
  from: { row: number; col: number };
  to:   { row: number; col: number };
  piece: Piece;
  captured?: Piece;
}

// 中文记谱
interface Notation {
  text: string;        // "炮二平五"
  side: Side;
}

// 引擎标识
type EngineId = 'pikafish' | 'gpt4o' | 'claude' | 'grok' | 'doubao' | 'qwen';

interface EngineInfo {
  id: EngineId;
  name: string;
  type: 'engine' | 'llm';
  description: string;
  available: boolean;   // 是否已配置Key或可调用
  color: string;        // 品牌色
}

// 思考过程事件（SSE）
type ThinkEvent =
  | { type: 'thinking'; text: string }            // 思考文本增量
  | { type: 'candidates'; moves: ScoredMove[] }   // 候选走法
  | { type: 'evaluation'; score: number }          // 评估分数
  | { type: 'move'; move: Move; notation: string } // 最终走法
  | { type: 'error'; message: string };

interface ScoredMove {
  notation: string;
  score: number;
}

// 棋谱记录
interface MoveRecord {
  round: number;
  red?: { move: Move; notation: string; thinking?: string };
  black?: { move: Move; notation: string; thinking?: string };
}

// 对局状态
interface GameState {
  board: Board;
  sideToMove: Side;
  history: MoveRecord[];
  status: 'playing' | 'red_win' | 'black_win' | 'draw';
  lastMove?: Move;
}
```

### 4.2 请求/响应示例

**POST /api/engine/think**
```typescript
// Request
{
  engineId: EngineId;
  state: GameState;        // 当前局面
  side: Side;              // 思考方
  settings: {
    apiKey?: string;       // 从localStorage透传
    depth?: number;        // Pikafish深度
    temperature?: number;  // LLM温度
  };
}
// Response: SSE 流，事件类型见 ThinkEvent
```

**POST /api/notation/parse**
```typescript
// Request
{ text: '炮二平五'; state: GameState; side: Side }
// Response
{ ok: true; move: Move } | { ok: false; error: string }
```

## 5. 服务端架构图

```mermaid
flowchart TD
    Router["路由层 routes/"]
    EngineManager["引擎管理器 EngineManager"]
    PikafishAdapter["PikafishAdapter (UCI子进程)"]
    LLMAdapter["LLMAdapter (OpenAI/Claude/Grok/豆包/Qwen)"]
    MockAdapter["MockAdapter (规则AI)"]
    RuleEngine["规则引擎 RuleEngine"]
    NotationParser["NotationParser 中文记谱"]
    GameStore["GameStore 内存对局状态"]
    SSE["SSE流式输出"]
    Router --> EngineManager
    Router --> RuleEngine
    Router --> NotationParser
    Router --> GameStore
    EngineManager --> PikafishAdapter
    EngineManager --> LLMAdapter
    EngineManager --> MockAdapter
    PikafishAdapter --> SSE
    LLMAdapter --> SSE
    MockAdapter --> SSE
    RuleEngine --> EngineManager
    NotationParser --> RuleEngine
```

## 6. 数据模型

本项目无数据库，所有状态保存在：
- **服务端内存** `GameStore`: 当前对局 `GameState`（单对局，重启后丢失）
- **客户端 localStorage**:
  - `xq_engine_keys`: `{ [engineId: string]: string }` API Key
  - `xq_engine_settings`: 各引擎参数（深度、温度等）

### 6.1 棋盘初始布局（DDL 等价）

```typescript
// 初始局面定义 (shared/initialBoard.ts)
const INITIAL_BOARD: Board = [
  // row 0: 黑方底线
  [bChariot, bHorse, bElephant, bAdvisor, bKing, bAdvisor, bElephant, bHorse, bChariot],
  // row 1
  [null, null, null, null, null, null, null, null, null],
  // row 2: 黑方炮位
  [null, bCannon, null, null, null, null, null, bCannon, null],
  // row 3: 黑方卒位
  [bPawn, null, bPawn, null, bPawn, null, bPawn, null, bPawn],
  // row 4-5: 楚河汉界
  [null, null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null, null],
  // row 6: 红方兵位
  [rPawn, null, rPawn, null, rPawn, null, rPawn, null, rPawn],
  // row 7: 红方炮位
  [null, rCannon, null, null, null, null, null, rCannon, null],
  // row 8
  [null, null, null, null, null, null, null, null, null],
  // row 9: 红方底线
  [rChariot, rHorse, rElephant, rAdvisor, rKing, rAdvisor, rElephant, rHorse, rChariot],
];
```

## 7. LLM Prompt 设计

统一 system prompt 模板，要求LLM：
1. 用中文描述当前局面分析
2. 列出3-5个候选走法及理由
3. 给出最终走法（中文记谱格式如"炮二平五"）

```text
你是一位中国象棋高手。当前轮到{红方/黑方}行棋。
当前棋盘（FEN表示）：{fen}
请：
1. 简要分析当前局面（30-80字）
2. 列出3个候选走法及简要理由
3. 给出最终选择的走法，必须使用中文记谱（如"炮二平五"或"车9平8"）

输出JSON格式：
{"thinking": "...", "candidates": [{"notation": "...", "reason": "..."}], "move": "炮二平五"}
```

LLM 返回的中文记谱由后端 `NotationParser` 校验为合法坐标走法；若非法则触发重试或降级为 Mock。
