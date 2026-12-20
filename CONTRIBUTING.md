# 参与改进

提交改动前请在项目根目录运行 `npm test`。测试不需要安装依赖，也不需要登录 GitHub。

- `src/`：CLI 命令、安装生命周期和 Agent 适配器。保持 Node.js 18+ 与跨平台路径兼容。
- `skill/`：实际安装到 Agent 的知识库工作流、模板与规范；`skill/README.md` 是规范自身的说明。顶层 `README.md` 讲文档体系与使用起点，`docs/building-the-knowledge-base.md` 说明如何从已有资料、架构和核心流程搭起整个项目的知识；命令行说明见 `docs/commands.md`。
- `test/`：使用临时目录测试 CLI、打包和安装，不修改真实项目或全局 Agent 配置。

改动安装路径或清单时，请覆盖首次安装、手工修改保护、升级或卸载、损坏/异常的文件系统状态。改动知识库校验时，请分别覆盖有效文档和失效链接。

GitHub Issues 与 Pull Request 均可用于反馈。提交凭据、私有业务文档和个人知识库到本仓库之前，请先移除。
