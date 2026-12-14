# laplace 个人网站

线上地址：https://laplaceyoung.github.io/LaplaceYoung/

黑白粗糙手绘风格的个人站。插画由生图模型画出，再用 `gen/trace.py` 矢量化为 SVG 路径（`gen/assets.js`），由原生 JS 驱动 line boil、逐帧走路和跑酷小游戏。

## 页面

| 路径 | 内容 |
| --- | --- |
| `/` | 报头、房间导航、跑酷、最近文章、奇思、来信 |
| `/posts/` | 文章列表，按年份分组，可按标签筛选 |
| `/posts/<slug>/` | 正文、目录、阅读进度、上一篇/下一篇、Issue 评论 |
| `/ideas/` | 奇思便签墙 |
| `/ideas/<slug>/` | 单张大便签，左右翻页 |
| `/design/` | 设计实验索引墙，按分类筛选 |
| `/design/<slug>/` | 可交互 demo playground、参数面板与拆解笔记 |
| `/guestbook/` | 留言墙（GitHub Issue） |
| `/about/` | 理念与经历：武汉大学 → 光谷 → 漕河泾 |
| `/404.html` | 404 |
| `/rss.xml` `/sitemap.xml` | 订阅与索引 |

## 写文章 / 记奇思

在 `content/posts/` 或 `content/ideas/` 新建 `YYYY-MM-DD-<slug>.md`，push 到 `main`，约 2 分钟后上线。

```markdown
---
title: 标题
date: 2026-12-07
tags: [AGI, 随笔]      # 仅文章
summary: 一句话摘要     # 仅文章，可选
icon: bulb             # 仅奇思，可选：tea pencil eye plane bulb note spiral cloud star
size: lg               # 仅奇思，可选：lg wide
draft: true            # 可选，草稿不发布
---

正文，标准 Markdown。文章里的 `##` 会进目录。
```

## 写设计实验

在 `content/design/` 新建 `YYYY-MM-DD-<slug>.md`，并在 `src/design/<demo>/` 放对应的静态 JS/CSS/HTML 资产。资产会被复制到 `_site/assets/design/<demo>/`；详情页直接把可交互 demo 和参数面板嵌入页面，不使用 iframe。新的 demo 类型需要在 `build.py` 的渲染分支里登记一次。

```markdown
---
title: 标题
date: 2026-12-14
category: 视觉效果
tags: [动效, WebGL]
summary: 一句话摘要
status: 复刻
source: https://example.com/  # 可选
demo: <demo>                 # 对应 src/design/<demo>/
---

拆解正文，标准 Markdown。
```

## 留言与评论（GitHub Issue）

- 留言：带 `guestbook` 标签的 open Issue。页面按钮会打开 `.github/ISSUE_TEMPLATE/guestbook.yml`。
- 文章评论：带 `comment` 标签、标题以 `[slug]` 开头的 Issue，其评论显示在对应文章下。
- 隐藏：关闭 Issue，或加 `hidden` 标签。
- 我的回复：在 Issue 下评论即可，会显示在便签下方。
- 新留言、新评论会触发 Actions 重建；另有每日定时构建。

## 构建与部署

- `build.py`：Python 静态生成器（依赖 `markdown pyyaml fonttools brotli`）。读取 Markdown，构建时拉取 Issue，生成 `_site/`；标题字体按页面实际用字做 Noto Serif SC Black 子集。
- 本地预览：`OFFLINE=1 python3 build.py`，再把 `_site` 以 `/LaplaceYoung/` 路径托管。
- 部署：`.github/workflows/pages.yml` 在 push / issues / issue_comment / 每日定时时构建，并发布到 GitHub Pages。
- 仓库根目录的 `README.md` 是 GitHub 主页，网站不会修改它。
