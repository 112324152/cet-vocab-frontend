# 四六级背单词

Vue3 + Spring Boot + MySQL + Ollama 的记忆型背单词应用，算法基于 SM-2 间隔重复。

![词境远征](docs/screenshots/expedition-lobby.png)

## 功能
- 四六级词库（3920 词，CET4/CET6 标注）
- SM-2 间隔重复算法，按遗忘曲线推送复习
- 熟词/生词标记，状态持久化
- AI 问答（Ollama 流式输出）
- 站内游戏「词境远征」：3–5 分钟的三境回合制词义战斗，带连击、回响重答与每局遗物三选一

## 词境远征

新增路由 `/expedition`，也可以从学习页的「词境远征」入口进入。游戏不是独立的另一套词库：它从现有的待复习 / 新词队列里取 16 个词，每个词**第一次作答**的结果会通过原有 `WordService.markState` 写回 SM-2 进度；同一局内答错后的「回响」重答只参与战斗，不会重复推进或重置复习间隔。

![战斗界面](docs/screenshots/expedition-battle.png)

玩法、遗物、接口与部署说明见 [docs/expedition.md](docs/expedition.md)。

## 快速启动（Docker）

docker compose up -d
docker exec cet-ollama ollama pull qwen2.5:3b
访问 http://localhost:5173

## 本地开发

- 后端：IDEA 运行 CetVocabBackendApplication（需要本地 MySQL + Ollama），或使用后端仓库的 Docker Compose。
- 前端：`npm install && npm run dev`
- 前端测试：`npm test`
- 前端构建：`npm run build`

词境远征的核心玩法不依赖大模型；原有 AI 问答和全文翻译保持不变。
