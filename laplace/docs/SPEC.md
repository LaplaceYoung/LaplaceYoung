# laplace 个人网站 — 需求与技术方案

> 站点名：laplace　GitHub：laplaceyoung　身份：AI PM
> 视觉：黑白、粗糙手绘、线条抖动（line boil）、短发男生角色贯穿全站
> 原则：页面上的固定文字一律由站主敲定（T 编号）；MD = 仓库 Markdown 内容；IS = GitHub Issue 内容

## 1. 页面清单

| 路由 | 页面 | 主插画 | 主要模块 | 数据来源 |
|---|---|---|---|---|
| `/` | 首页 | 报头角色 + 房间 | 报头、房间导航、跑酷游戏、最新文章、奇思便签、留言入口 | MD |
| `/posts/` | 文章列表 | 书堆上写作 | 大号 01、标签筛选、按年份分组的编号列表 | MD |
| `/posts/<slug>/` | 文章详情 | 正文插图 | 目录、阅读进度线、正文排版、上一篇/下一篇、评论 | MD + IS |
| `/ideas/` | 奇思列表 | 趴地画画 | 大号 02、错落便签墙（大/宽/普通三种尺寸） | MD |
| `/ideas/<slug>/` | 奇思详情 | 便签 | 单张大便签、左右翻页 | MD |
| `/guestbook/` | 留言 | 梯子贴留言墙（反白） | 黑底页头、留言按钮、图钉便签墙、站主回复 | IS |
| `/about/` | 关于 | 牵机器人走在路上（老人、孩子、农人、轮椅使用者、断链、开笼、太阳） | 理念大字、主插画、关于正文、经历路线（武大 → 光谷 → 漕河泾）、社交链接 | 固定文字 |
| `/404` | 迷路 | 手电照洞 | 镂空 404、说明、回首页 | 固定文字 |

导航四项：文章 / 奇思 / 留言 / 关于（T02 T03 T04 T27）。页脚：T20、GitHub、RSS、回到顶部。
联系方式不单独建页，放在关于页底部和页脚。

## 2. 内容模型（仓库即 CMS）

```
src/content/posts/2026-12-06-hello.md
---
title: 标题
date: 2026-12-06
tags: [AI, 产品]
cover: ./cover.png      # 可选，黑白插图
issue: 12               # 可选，对应评论 Issue；为空时首次构建自动创建
draft: false
---
正文……

src/content/ideas/2026-12-06-xxx.md
---
title: 一句话
date: 2026-12-06
icon: bulb              # bulb/spiral/plane/cloud/star/eye/note/tea/pencil
size: lg                # lg/wd/普通，控制便签墙尺寸
---
```

发文 = 在仓库新增一个 md 文件并 push；GitHub Actions 自动构建发布，约 1–2 分钟上线。

## 3. 留言与评论（GitHub Issue）

- 留言：`.github/ISSUE_TEMPLATE/guestbook.yml` 表单，自动打 `guestbook` 标签。留言页按钮跳转到 `issues/new?template=guestbook.yml`。
- 评论：每篇文章对应一个带 `comment` 标签的 Issue，文章页按钮跳到该 Issue。
- 站主回复：在 Issue 下回复，页面上显示为便签下方的“回复”区。
- 显示：构建时用 GitHub REST API 拉取 Issue 和评论，渲染成手绘气泡/便签。
- 触发重建：`issues`、`issue_comment` 事件和 push 都会触发 Pages 工作流，另加每日定时兜底。
- 审核：关闭 Issue 或去掉标签即从页面隐藏；可加 `hidden` 标签。

## 4. 技术栈

- Astro（静态输出，零运行时框架），内容集合 + zod schema 校验 front matter。
- 插画：生图 → potrace 矢量化 → 内联 SVG symbol（`gen/` 下脚本可复现）。
- 动画：CSS steps() 逐帧 + SVG feTurbulence 抖线；跑酷游戏为原生 JS + SVG。`prefers-reduced-motion` 时关闭。
- 字体：Noto Serif SC / Noto Sans SC 子集化（按全站实际用字裁剪），保证无豆腐块且体积可控。
- RSS：`@astrojs/rss` 输出 `/rss.xml`。
- 部署：`actions/deploy-pages`。

## 5. 仓库与地址（需要你决定）

| 方案 | 仓库名 | 地址 | 说明 |
|---|---|---|---|
| 推荐 | `laplaceyoung.github.io` | https://laplaceyoung.github.io/ | 根路径，链接最短 |
| 备选 | `laplace` | https://laplaceyoung.github.io/laplace/ | 需配置 base 路径 |
| 当前 | `LaplaceYoung`（子目录 `laplace/`） | https://laplaceyoung.github.io/LaplaceYoung/laplace/ | 已部署，README 保留在根路径 |

原型里的 Issue 链接暂按推荐方案写。

## 6. 文字位清单（全部待你敲定）

| 编号 | 位置 | 编号 | 位置 |
|---|---|---|---|
| T01 | 站点名（已定：laplace） | T17 | 评论按钮 |
| T02–T04, T27 | 导航四项 | T18 / T19 | 留言页标题 / 说明 |
| T05 / T06 | 首页主标题 / 一句话介绍 | T20 | 页脚 |
| T07 | 首页主按钮 | T26 | 游戏的无障碍说明 |
| T08 / T09 | 文章区标题 / 查看全部 | T28 / T29 | 文章页标题 / “全部”筛选 |
| T10 | 奇思区标题 | T31 / T32 | 上一篇 / 下一篇 |
| T11 / T12 | 留言区标题 / 留言按钮 | T33 | 奇思页标题 |
| T13 / T14 | 关于标题 / 正文 | T38 | 关于页理念大字 |
| T15 | 返回 | T39 | 经历标题 |
| T16 | 评论区标题 | T40–T42 / T45–T47 | 三段经历的年份 / 描述 |
|  |  | T43 / T44 | 404 说明 / 回首页 |

另：游戏里武大牌坊匾额目前写“国立武汉大学”，等你确认保留 / 改“武汉大学” / 留空。

## 7. 文案草稿（仅供挑选，未写进页面）

- T38 理念大字：
  - A「让 AGI 成为每个人的杠杆」
  - B「生产力属于每一个人」
  - C「更平等，更自由，更轻松地工作」
- T05 首页主标题：A「在做 AI 产品，也在想 AI 之后的世界」 B「laplace 的草稿本」
- T06 一句话介绍：「AI PM。相信 AGI 应该带来平权、自由，和正常的生产力解放。」
- T14 关于正文：「我是一名 AI 产品经理。我希望 AGI 不只服务少数人，而是让老人、孩子、农人、行动不便的人都能用上它，把人从重复劳动里解放出来，去做真正想做的事。」
- T43 404 说明：「这里什么都没有，只有一个洞。」

## 8. 实施步骤

1. 你确认文字位、仓库名、牌坊匾额。
2. 搭 Astro 工程：拆出 Header / Footer / Runner / Note / PostRow / Bubble 等组件，迁移原型样式。
3. 内容集合 + 示例 md；Issue 拉取脚本 + 模板 + 工作流。
4. 字体子集化、RSS、SEO（OG 图用黑白插画）。
5. 桌面/手机全页截图回归、无障碍与减少动态检查，然后创建仓库并部署。
