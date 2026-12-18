# KnowFlow · 个人知识学习工作台

在 Codex 里学习，在 DeepSeek Harness 里说「继续昨天的学习」。两端读取同一份学习检查点，不需要复制聊天记录。

**阶段：需求与技术验证准备。** 已实现 TypeScript 本地学习检查点原型，尚无可安装插件。以下是目标体验。

1. 选定本机 Obsidian 知识库，授权指定飞书多维表格。
2. 说「带我读收集箱里的第一篇文章」。宿主结合历史笔记讲解，记录疑问。
3. 说「今天到这里」。检查草稿和差异，确认后保存笔记并回写任务状态。
4. 换一个宿主继续学习，从上次没解决的问题开始。

## 开发入口

- [产品需求与验收标准](docs/product/PRD.md)
- [技术生态调研与验证计划](docs/research/ecosystem.md)

`src/knowflow` 放共享业务、连接器和工具接口；`adapters` 放宿主适配；`skills` 放学习流程；`templates` 放笔记和表格模板；`tests` 只用合成数据。

个人知识库、授权凭据和学习数据库应存放在代码仓库之外。

## v0.1 原型（Node.js 24）

```sh
npm ci
npm run check
npm test
npm run kf -- dsh save demo Attention 0 单头 多头
npm run kf -- codex resume demo Attention
```

这里的宿主名仅选择适配入口，不启动真实宿主。首次保存用版本 0，后续传入上次读取的 revision。历史以明文保存在系统 LOCALAPPDATA（缺省用户目录）下的 `.knowflow/learning.db`，可用 KNOWFLOW_HOME 指定独立目录。工作区按名称逻辑隔离，不是权限边界。

目标为 DSH 原生插件与 Codex Plugin 共用核心和 skills，飞书及 Obsidian 均优先使用官方 CLI。原生注册与外部读写尚未实现。
