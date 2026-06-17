# CLAUDE.md — Shy 个人品牌网站

## 部署方式

网站通过 **Cloudflare Pages** 托管，连接 GitHub 仓库 `sunye369/shy-website`，每次 Push 到 `master` 分支会自动触发构建和部署。

- **GitHub 仓库**：`git@github.com:sunye369/shy-website.git`
- **Cloudflare Pages** 会读取根目录的 `_redirects` 和 `_headers` 配置文件

## 上传/更新网站

```bash
# 1. 暂存更改
git add <files>

# 2. 提交
git commit -m "<type>: <简短描述>"

# 3. 推送（Cloudflare Pages 自动部署）
git push origin master
```

**「提交 + 推送 = 上线」** ✨ Push 后约 1-2 分钟生效。

## Commit 风格

| 前缀 | 用途 |
|------|------|
| `feat:` | 新功能 |
| `style:` | 样式调整 |
| `refactor:` | 代码重构 |
| `perf:` | 性能优化 |
| `fix:` | 问题修复 |

## 不需要提交的内容

- `.playwright-mcp/` — Playwright MCP 测试截图/日志
- `docs/superpowers/` — 设计文档/开发计划
- `node_modules/`、`.env` 等
