# 植物大战僵尸（Plants vs. Zombies）HTML5 网页版

基于 **Vite + TypeScript + HTML5 Canvas 2D + Web Audio API** 开发的经典 5×9 草坪塔防网页游戏，零重型游戏引擎依赖，开箱即玩。

## ✨ 核心特性

- **三大主题高清地图**：
  - **白天模式（5 关递进）**：5×9 阳光后院高清背景、自然天降阳光、经典 5 排除草机。
  - **黑夜模式（2 关挑战）**：5×9 月光墓地高清背景、午夜蓝 HUD、萤火虫氛围、无天降阳光、随机墓碑障碍物与大波墓碑钻尸突袭。
  - **泳池模式（v2.0 新增，2 关挑战）**：6×9 碧波泳池后院高清背景（上下各 2 排草坪 + 中间 2 排泳池水路）、荷叶双层种植、三线射手三路齐射、鸭子救生圈水生僵尸与水路泳池清洁车。
  - **无尽生存模式**：开放全部经典植物，波次难度动态递增，本地记录最高波数与击杀数。
- **开局自选植物卡槽**：当关卡可用植物超过 8 张时，自动进入选卡准备阶段，支持自由搭配最多 8 张出战阵容与一键推荐阵容。
- **13 种经典植物**：向日葵、阳光菇、小喷菇、荷叶、墓碑吞噬者、豌豆射手、坚果墙、土豆雷、寒冰射手、双发射手、三线射手、食人花、樱桃炸弹。
- **6 种僵尸**：普通僵尸、旗帜僵尸、路障僵尸、撑杆跳僵尸、鸭子救生圈僵尸、铁桶僵尸。
- **便捷体验与音效**：
  - 经典风格 Web Audio API 音效 + 白天/黑夜/泳池三主题循环 BGM，暂停菜单支持 **音效音量 / BGM 音量** 独立调节。
  - 顶部 HUD 支持 **自动收集阳光开关（🧲）**、**1x/2x 倍速**、**铲子**、**暂停**。
  - 内置 **植物与僵尸图鉴手册** 与 **本地战绩排行榜**（`LocalStorage` 持久化）。

## 🎮 操作说明

| 操作 | 说明 |
| :--- | :--- |
| 鼠标左键点击阳光 | 收集阳光（开启 `🧲` 按钮后自动收集） |
| 鼠标左键点击卡牌 + 草坪 | 种植对应植物（墓碑吞噬者需种在墓碑上） |
| 鼠标右键 / `Esc` | 取消当前选中的植物或铲子 |
| 数字键 `1-9`、`0`、`G` | 快捷选中对应植物卡牌 |
| `S` | 切换铲子工具（移除已种植物） |
| `Space` | 暂停 / 继续游戏 |

## 🚀 本地运行与构建部署

### 环境要求
- Node.js >= 18
- npm >= 9

### 1. 安装依赖
```bash
npm install
```

### 2. 启动本地开发服务器
```bash
npm run dev
```
启动后在浏览器访问 `http://localhost:5173/`。

### 3. 运行单元测试
```bash
npm test
```

### 4. 生产构建与预览
```bash
npm run build
npm run preview
```

### 5. 一键部署指南

#### 方式 A：GitHub Pages（已内置自动工作流）
1. 将本项目推送至 GitHub 仓库的 `main` 分支。
2. 在仓库 `Settings -> Pages -> Build and deployment` 中将 **Source** 设为 **GitHub Actions**。
3. 每次推送到 `main` 分支时，[.github/workflows/deploy.yml](.github/workflows/deploy.yml) 会自动执行测试、构建并发布上线。

#### 方式 B：Vercel（零配置部署）
1. 在 [Vercel](https://vercel.com/) 导入本仓库。
2. 项目已包含 [vercel.json](vercel.json)，Vercel 会自动识别 Vite 构建与 `dist` 产物并配置静态资源强缓存。

## 📱 移动端适配
- 支持触控点击收集阳光、按住拖拽预览落点松手种植（拖出草坪区域自动安全取消，防止误种）。
- 顶部 HUD 内置 **全屏切换按钮（`⛶`）**，竖屏窄屏打开时会自动弹出可关闭的横屏游玩引导。

## 📁 项目结构

```text
├── public/assets/            # AI 生成的白天/黑夜高清草坪背景
├── src/
│   ├── config/               # 常量、11 种植物、5 种僵尸与关卡配置表
│   ├── core/                 # GameEngine、LawnGrid、SunManager、WaveManager、AudioManager、SaveManager
│   ├── entities/             # Plant、Zombie、Projectile、LawnMower、Particle
│   ├── render/               # Renderer、PlantSprites、ZombieSprites
│   └── ui/                   # HUD、Modals（主菜单/选卡/图鉴/战绩榜/结算）
└── index.html
```
