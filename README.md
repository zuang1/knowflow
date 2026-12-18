## v0.2 Alpha · 项目式学习

在 KnowFlow 根目录执行 `npm run study -- <本地仓库根目录>` 查看课程、候选入口、README、版本和文件索引。追加 `src/session.ts 0` 等参数精读指定文件。只分析已提交 HEAD，不执行目标项目代码。索引每页 50 项、源码每页 60 行（每行前 300 字符）。请只使用你允许模型读取的仓库，文件名过滤不保证排除全部秘密。

`npm run stage` 后更新插件并重启宿主，将 KNOWFLOW_PROJECT 指向目标仓库根目录（默认进程工作目录）。说「用 KnowFlow 带我学习这个项目，先讲用途、架构和文件职责」。解释由宿主结合 knowflow_project 返回的证据生成，学习进度按本地路径和提交隔离。只提供链接时需先确认并克隆。

[MIT License](LICENSE) · Node.js 24 · 开发预览版

运行 `npm ci`、`npm run init -- learn`、`npm run wizard` 可在本机绑定已有库和飞书 Base 数据表。可跳过任一服务。先配置官方 CLI；可用 KNOWFLOW_OBSIDIAN 和 KNOWFLOW_LARK 指定路径。`npm run stage` 生成两个本地开发包，不自动安装。插件加载后说「初始化 KnowFlow，先检测环境并预览绑定」。在对话中输入的库名和表链接可能发送给模型；建议使用专用学习库、表和本地向导。当前不自动建表或安装宿主插件。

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
