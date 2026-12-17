# 词境远征

「词境远征」是加在站内的 3–5 分钟回合制词义 Roguelike。它复用现有登录体系、词库和 SM-2 学习数据，不替换原来的学习流程。

![远征大厅](screenshots/expedition-lobby.png)

## 一局怎么玩

1. 每局从当前待复习词优先取 16 个，再用新词补足；如果账号的待复习和新词不够，才补已学词（接口返回的 `source` 为 `due` / `new` / `review`）。
2. 题目有两种：看词选义（约 2/3）和看义选词（约 1/3）。使用词库已有释义和同局其它词生成 4 个选项，不调用 LLM，也没有额外内容成本。
3. 三境依次是 **幽径 · 雾行妖** → **回声台 · 回声守卫** → **忘川 · 遗忘之主**。
4. 答对造成伤害并增加连击；答错失去生命、连击清零，该词会插回题卷，稍后以「回响」再出现。
5. 击败前两境的守门者后回满 10 点生命（至多回满 100）并三选一获得遗物；第二境后选完遗物就进入最终境。
6. 击败遗忘之主或生命归零时结算。未交手过的词不会写回学习数据。

### 战斗数值

- 生命：100
- 基础伤害：10；每层连击 +2，最多计算 5 层（无遗物最高 20）
- 敌人：

| 境界 | 敌人 | 生命 | 答错反击 |
| --- | --- | ---: | ---: |
| 幽径 | 雾行妖 | 40 | 7 |
| 回声台 | 回声守卫 | 56 | 10 |
| 忘川 | 遗忘之主 | 68 | 14 |

### 遗物

每局在两次营火各选一次，三个不重复的选项随机出现，只在本次远征生效。

| 遗物 | 效果 |
| --- | --- |
| 余烬护符 | 每场战斗第一次答错时，不掉生命 |
| 回响铃 | 每次答错后，回复 5 点生命 |
| 连击刻印 | 连击每层伤害加成从 +2 提升为 +4 |
| 守夜盾 | 每场战斗开始时，获得 12 点护盾 |
| 潮汐心 | 每场战斗第一次达到 3 连击时，回复 10 点生命 |
| 磐石契 | 每次受到的伤害减少 2 点（最少 1 点） |

## 与原学习系统的关系

- 开局用 `GET /api/expedition/blueprint` 取目标词：先取到期复习词 `word_state.next_review_at <= NOW()`，不足再取未学词，最后才补已学词。
- 一局结束调用 `POST /api/expedition/runs`，一次请求内完成：
  1. 查询同一 `clientRunId` 是否已结算；重复请求直接返回当前汇总，因此网络重试是幂等的；
  2. 对每个实际交手过的词，以**第一次作答**的 `known / unknown` 结果调用一次原有 `WordService.markState`；
  3. 写入 `expedition_run` 汇总，返回大厅需要的 `ExpeditionSummaryDto`。
- 回响重答和因题卷耗尽而重复出现的词不额外写回，所以不会因为同一局内重复答对而虚增复习次数。
- 游戏不直接改 `word_state` / `review_log`，只复用 `WordService.markState`，原有学习页、记录页、每日目标和 SM-2 规则保持一致。

## 接口

以下接口均要求已登录会话（注册用户或游客会话均可），由后端仓库的 `ExpeditionController` 提供。

### `GET /api/expedition/blueprint`

```json
{
  "targets": [
    {
      "id": 1,
      "text": "abandon",
      "phonetic": "...",
      "meanings": ["..."],
      "example": "",
      "level": "CET4,CET6",
      "source": "due"
    }
  ]
}
```

最多 16 个目标词。`source` 是 `due`、`new` 或 `review`，目前只用于界面标记。

### `GET /api/expedition/summary`

```json
{
  "totalRuns": 3,
  "victories": 1,
  "bestCleared": 2,
  "todayRuns": 0,
  "currentStreak": 2,
  "bestStreak": 4,
  "totalQuestions": 46,
  "firstTryCorrect": 29,
  "wordsReviewed": 34,
  "bestCombo": 7
}
```

`bestCleared` 为通过的境界数（0–3）。连续天数按服务器所在时区的 `LocalDate.now()` 与已完成远征的日期计算；今天还没完成时，只要昨天有记录仍延续连续天数。

### `POST /api/expedition/runs`

```json
{
  "clientRunId": "crypto.randomUUID()",
  "cleared": 3,
  "victory": true,
  "hpRemaining": 42,
  "questions": 11,
  "firstTryCorrect": 10,
  "maxCombo": 8,
  "wordResults": [
    { "wordId": 1, "known": true },
    { "wordId": 2, "known": false }
  ]
}
```

`cleared` 是已经通过的境界数，`victory=true` 时必须为 3；`wordResults` 只包含实际首次作答过的词，每个词至多一条。后端会校验界限、重复词和单词是否存在，并以事务方式完成写回与记录插入。

### 数据表

`expedition_run` 只保存一局的汇总和幂等键 `(user_id, client_run_id)`。学习状态仍只存在原有 `word_state` 和 `review_log` 中。

## 前端结构

- `src/pages/ExpeditionPage.vue`：路由页面、页面状态机切换、离开确认
- `src/composables/useExpedition.ts`：开局、答题、回响队列、遗物结算、进入下一境、结算与重试
- `src/game/expedition.ts`：题目生成、随机工具、伤害与常量定义
- `src/game/expeditionApi.ts`：与远征接口通信
- `src/components/expedition/`：大厅、战斗、遗物三选一、结算与敌人 SVG
- `src/components/NavBar.vue` 增加「远征」页签；`src/pages/StudyPage.vue` 增加游戏入口

游戏页面基于原有 Vue 3 和接口会话工作；没有新增第三方运行时依赖。`vitest` 仅作为开发依赖用于测试。

## 测试

前端：

```bash
npm test
npm run build
```

后端（在后端仓库）：

```bash
./mvnw test
./mvnw -DskipTests package
```

前端测试覆盖题目生成、伤害计算、完整胜利流程、答错回响、失败提交、营火治疗、护盾、余烬、磐石、回响铃与潮汐心等逻辑。后端单元测试覆盖选词优先级、写回原 SRS、幂等、参数校验和连续天数计算。

## 部署提示

1. 后端与前端均需更新。后端启动时通过 `spring.sql.init.mode=always` 执行 `src/main/resources/db/expedition-schema.sql`，其中只有 `CREATE TABLE IF NOT EXISTS expedition_run`；新库的 `docker/mysql/init.sql` 也同步包含该表。
2. 如果线上数据库用户没有 DDL 权限，先手动执行 `docker/mysql/init.sql` 文件末尾的 `expedition_run` 建表语句，再启动后端。
3. 前端重新执行 `npm ci && npm run build` 并重建 Caddy 镜像即可；现有 Caddyfile 的 `try_files {path} /index.html` 已能处理 `/expedition` 的刷新直达。
4. 数据库迁移很轻，只新增一张表，不修改已有表和既有列。

## 当前版本没有做

- 没有 AI 生成题干、听力题和在线排行榜，以避免增加成本和降低首版稳定性；
- 不保存进行中的一局（刷新/离开后需要重新开始）；只有完整结算的一局会提交给后端；
- 没有放置类挂机、付费道具或体力，后续若要加，应继续以不破坏学习效果为前提。
