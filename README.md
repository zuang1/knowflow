# KnowFlow · 从读懂开源项目到独立实践

**v0.2.0-alpha.1 · Project Learning Engine** | [更新日志](CHANGELOG.md) | [MIT](LICENSE)

KnowFlow 为 DeepSeek Harness 和 Codex 提供项目式学习工具。先弄清项目解决什么问题，再看整体架构、文件职责和一次实际调用，最后通过实验验证理解。

## 用 KnowFlow 自己上第一课

准备 Node.js 24、npm 和 Git。在仓库根目录运行：

```sh
npm ci
npm run study -- .
npm run study -- . src/session.ts 0
```

第一条 `study` 命令输出当前提交的 README 摘录、文件索引、依赖和九章路线。第二条返回带行号的源码。试着回答：为什么 DSH 保存的进度，Codex 也能恢复？对照 `checkpoints` 的主键与读取条件验证你的答案。

## 在 Agent 中学习

`npm run stage` 将开发包生成到 `.local/stage/dsh` 和 `.local/stage/codex`，不会自动安装或更新宿主。加载对应插件并重启宿主后，可这样提问：

> 用 KnowFlow 带我学习当前项目。先讲它为谁解决什么问题，再用一条调用链解释整体架构。按目录列出文件职责，标明源码依据和还没验证的推测。

> 继续上次的章节。先考我一道题，等我回答后再讲解。下课时预览教学笔记。

[`knowflow_project`](src/project.ts) 提供源码证据；[项目学习 Skill](skills/project-learning/SKILL.md) 指导宿主讲解；[`knowflow_lesson`](src/lesson.ts) 处理章节进度、自测、草稿和同步。

课程顺序：项目用途 → 技术栈 → 架构与数据流 → 文件地图 → 业务调用链 → 源码精读 → Git 演进 → 动手实验 → 复述与迁移。

## 配置与边界

- `npm run init -- learn` 建立学习空间。`npm run wizard` 可选绑定 Obsidian 库和飞书已有 Base 数据表，需对应官方 CLI。用 `npm run doctor` 检查连接。
- 本地分析默认使用进程工作目录，可用 `KNOWFLOW_PROJECT` 指定 Git 根目录。仅分析已提交的 HEAD。GitHub URL 首次导入需确认，使用浅克隆，不自动更新缓存。
- 进度按项目路径、提交和章节隔离。同机两个宿主应使用相同的 `KNOWFLOW_HOME`。SQLite 明文存储，请放在代码仓库之外。
- 文件职责和导入关系是候选结果，不等于真实调用图。只分析允许模型访问的项目；过滤不能保证排除所有敏感内容。
- 笔记只创建到 `KnowFlow/Drafts/`；飞书同步替换指定已有记录的文本字段。先检查预览再确认。当前为开发预览版，真实宿主自然语言全流程仍待验收。

## 开发

运行 `npm run check`、`npm test`、`npm run stage`。参阅[产品需求](docs/product/PRD.md)和[技术调研](docs/research/ecosystem.md)。
