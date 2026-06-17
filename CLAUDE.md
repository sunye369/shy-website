# CLAUDE.md — Shy 个人品牌网站

## 项目概述

这是 **Shy（sunye369）** 的个人品牌网站，展示全栈开发者的作品集、技能、经历、博客与摄影墙。

- **类型**：纯静态网站（HTML + CSS + JS）
- **样式方案**：Tailwind CSS（CDN 引入）+ 手写 CSS
- **动效库**：GSAP 3 + ScrollTrigger（CDN 引入）
- **博客页**：Vue 3（CDN 引入，prod 版本）驱动博客筛选 + Lightbox
- **WebGL**：自定义 WebGL Shader 背景动效（`assets/js/webgl-shader.js`）

## 项目结构

```
/
├── index.html              # 主页（Hero、关于、技能、作品、经历、联系）
├── blog.html               # 博客 & 摄影墙（Vue 3 驱动）
├── _redirects              # Cloudflare Pages 路由规则
├── _headers                # Cloudflare Pages 安全头与缓存策略
├── assets/
│   └── js/
│       ├── common.js       # 全站共享：背景流光、导航栏、页面转场、回到顶部、滚动进度条
│       ├── home.js         # 主页专属：打字机效果、Hero 动效、ScrollReveal、时间线动画
│       ├── blog.js         # 博客页专属：Vue 3 博客筛选/展开、Lightbox、滚动动画
│       └── webgl-shader.js # WebGL 背景 Shader 动效（仅主页加载）
├── .gitignore
└── docs/superpowers/       # 设计文档与开发计划（不提交）
```

## 部署方式

### Cloudflare Pages（自动部署）

网站通过 **Cloudflare Pages** 托管，连接 GitHub 仓库 `sunye369/shy-website`，每次 Push 到 `master` 分支会自动触发构建和部署。

- **GitHub 仓库**：`git@github.com:sunye369/shy-website.git`
- **Cloudflare Pages** 会读取根目录的 `_redirects` 和 `_headers` 配置文件
- **线上域名**：Cloudflare Pages 默认域名（`*.pages.dev`）

### 上传/部署命令

当对代码做了修改，需要更新线上网站时，只需以下三步：

```bash
# 1. 暂存更改
git add <files>

# 2. 提交
git commit -m "<type>: <简短描述>"

# 3. 推送到 GitHub（Cloudflare Pages 会自动部署）
git push origin master
```

**简记：「提交 + 推送 = 上线」** ✨ Push 后等一两分钟，Cloudflare 自动部署完成。

### Commit 风格

参考仓库已有的 commit 风格：

| 前缀 | 用途 |
|------|------|
| `feat:` | 新功能 |
| `style:` | 样式调整 |
| `refactor:` | 代码重构 |
| `perf:` | 性能优化 |
| `fix:` | 问题修复 |

### 不需要提交的内容

- `.playwright-mcp/` — Playwright MCP 测试截图/日志
- `docs/superpowers/` — 设计文档/开发计划
- `node_modules/`、`.env` 等

## 技术要点

### 页面架构

- **主页**（index.html）：纯 DOM 操作（`common.js` + `home.js`），不依赖 Vue，保证静态页面在任何环境下都能渲染
- **博客页**（blog.html）：Vue 3 CDN 引入（`vue.global.prod.js`），驱动博客筛选/展开/摄影墙 Lightbox
- **全站共享**（common.js）：背景流光 Blob 呼吸动画、导航栏毛玻璃效果、页面转场动画、回到顶部按钮、滚动进度条、统一的滚动调度器

### 性能策略

- GSAP 动效仅在非 `prefers-reduced-motion` 时启用（无障碍）
- 所有滚动事件通过统一调度器（`requestAnimationFrame` + `site:scroll:update` 自定义事件）合批
- WebGL Shader Canvas 设置 `pointer-events: none` 不阻挡交互
- 图片懒加载（`loading="lazy"`）
- 静态资源（`/assets/*`）设置 1 年强缓存（Cloudflare `_headers`）

### 设计风格

- 淡蓝紫粉渐变背景 + 5 个模糊光斑 Blob
- 玻璃拟态卡片（`glass-card`）：毛玻璃 + 白色半透明 + Hover 上浮
- Bento Grid 布局
- 衬线字体（Noto Serif SC）用于标题，无衬线（Inter）用于正文
- 「液态按钮」（`liquid-button`）：多层渐变 + SVG 滤镜位移 + 内阴影
