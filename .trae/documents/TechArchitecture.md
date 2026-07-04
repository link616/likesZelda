# 3D 冒险游戏 Demo 技术架构

## 1. 架构设计
单 HTML 文件架构，所有逻辑内联。Three.js 通过 CDN 加载，HUD 使用纯 HTML/CSS 覆盖层。

```mermaid
flowchart TD
    subgraph "前端层 (浏览器)"
        A["HTML 骨架 + CSS UI"]
        B["Three.js CDN"]
        C["游戏主循环 JS"]
    end
    subgraph "游戏逻辑层"
        D["场景/相机/渲染器"]
        E["玩家控制器"]
        F["敌人 AI"]
        G["碰撞检测"]
        H["解谜/任务状态机"]
    end
    subgraph "输入层"
        I["键盘输入"]
        J["鼠标输入"]
        K["触屏虚拟摇杆"]
    end
    A --> C
    B --> C
    I --> E
    J --> E
    K --> E
    C --> D
    D --> E
    E --> G
    F --> G
    G --> H
    H --> A
```

## 2. 技术说明
- 前端：纯 HTML5 + CSS3 + 原生 JavaScript（无框架，无构建）
- 3D 引擎：Three.js r160+（通过 jsDelivr CDN 引入，使用 ES Module + importmap）
- 渲染：WebGLRenderer，开启抗锯齿但关闭高开销后处理
- 输入：KeyboardEvent / MouseEvent / TouchEvent 统一抽象为虚拟输入状态
- 部署：单文件 `index.html`，直接双击或任意静态服务器打开

## 3. 模块划分（单文件内逻辑分区）
| 模块 | 职责 |
|------|------|
| `Input` | 键盘/鼠标/触屏输入采集，输出统一 `{moveX, moveY, jump, attack}` |
| `Scene` | Three.js 场景搭建：地面、山、水、建筑、边界墙、光照、雾 |
| `Player` | 玩家网格、移动、跳跃物理、攻击判定、HP |
| `Enemy` | 敌人网格、追踪 AI、伤害判定、死亡 |
| `Puzzle` | 钥匙拾取、门开关、终点检测、任务状态 |
| `Camera` | 第三人称跟随相机，平滑插值 |
| `HUD` | HP 条、任务文字、摇杆、按钮、结束界面 |
| `GameLoop` | requestAnimationFrame 主循环，统一 update + render |

## 4. 数据模型
游戏运行时状态对象（无持久化，刷新即重置）：

```javascript
const GameState = {
  player: { hp: 100, maxHp: 100, position: Vector3, velocity: Vector3, hasKey: false },
  enemies: [{ position, hp, alive }],
  puzzle: { keyPicked: false, doorOpen: false, reachedGoal: false },
  status: 'playing' | 'won' | 'dead'
}
```

## 5. 输入抽象设计
统一输入状态，避免多端逻辑分叉：
```javascript
const InputState = {
  move: { x: -1..1, y: -1..1 },  // 摇杆/WASD/方向键归一化
  jumpPressed: boolean,
  attackPressed: boolean
}
```
- 键盘：WASD/方向键 → move 向量；Space → jump；鼠标左键/J/K → attack
- 触屏：左下虚拟摇杆拖拽 → move 向量；右下按钮 → jump/attack
- 攻击采用"按下边沿触发"避免连续误伤

## 6. 碰撞与物理
- 简化物理：玩家仅做重力 + 跳跃垂直速度，无完整物理引擎
- 碰撞：AABB 包围盒检测（玩家 vs 边界墙/山体/门/敌人/钥匙/终点）
- 水池区域：进入视为不可通行（撞回），不实现游泳
- 攻击判定：玩家攻击时检测前方扇形区域内的敌人

## 7. 性能策略
- 像素比限制：`renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`，iPad 上避免 4x 开销
- 阴影：仅方向光开启阴影贴图，分辨率 1024，只让玩家与敌人投影
- 多边形：所有几何体使用低分段（≤32）
- 雾效：开启 `fog` 减少远处绘制感知
- 主循环：固定时间步逻辑 + 渲染解耦（简化版：dt clamp）

## 8. 兼容性要点
- iPad Safari：使用 `touch-action: none` 防止页面滚动；监听 `touchstart/move/end` 并 `preventDefault`
- 横竖屏：监听 `resize` 与 `orientationchange`，重算相机 aspect 与 HUD 布局
- Edge：标准 WebGL + ES Module + importmap，Edge 79+ 完全支持
- 不使用 Chrome 专属 API（如 WebGPU），统一走 WebGL
