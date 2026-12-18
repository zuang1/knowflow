# 技术生态调研 · 2026-12-18

范围：官方文档与源码仓库初查，未安装或联调。以下区分已查事实与拟验证方案。

|对象与依据|已查事实|设计选择与限制|
|---|---|---|
|[Codex Skills](https://learn.chatgpt.com/docs/build-skills)|仓库级 `.agents/skills` 下的技能使用含 name、description 的 SKILL.md。|先做仓库内续学样例；用户在任意目录可用还需验证用户级安装。|
|[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) · [上游技能组件](https://github.com/deepseek-ai/deepseek-harness/tree/HEAD/packages/connector/upstream-skills)|采用 Cordis 插件体系，存在供 CLI 应用插件注册入口技能的组件。|不能据此认定会自动加载 Codex 的目录。优先验证本地命令调用，再评估原生插件和 MCP。|
|[飞书官方 CLI](https://github.com/larksuite/cli)|官方维护 CLI，提供认证机制和 Agent Skills。|优先验证复用，避免重写认证。需测中国版飞书、自建应用审批、表格资源授权、令牌刷新与分发依赖；不承诺只需网页登录。|
|[Obsidian CLI](https://obsidian.md/help/cli)|CLI 依赖桌面应用运行，首次调用可启动应用。|基础读写直接操作 Markdown；需要应用索引或打开笔记时再考虑 CLI。|

## 推荐验证顺序

1. 本机用临时工作区和合成笔记，做一个共享 CLI，输出版本化 JSON。Codex 保存检查点，DSH 从另一目录读取并反向写回。记录两端版本、沙箱授权和中文路径表现。若受限，分别验证 stdio MCP；不要维护两套状态库。
2. 在测试飞书表中读取一条记录、更新状态、撤权后重试；确认能限制到目标资源。若官方 CLI 增加用户安装步骤或权限过宽，比较直接 API 方案及凭据管理成本。
3. 临时 Vault 验证双链、属性保留、编辑冲突和重复请求。模拟飞书失败，恢复后应只有一篇笔记、一条状态更新。
4. 干净 Windows 环境验证安装、升级、卸载，不要求用户编辑 JSON 或安装开发工具。卸载不删除知识资产。通过后再确定 Python 打包方式和宿主适配清单。

暂定共享核心为 Python + SQLite，CLI 与 MCP 复用同一业务接口。先用标题、别名、标签和正文检索；用中文样本测召回后再决定是否增加向量索引。
