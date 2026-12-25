# Core AI Source Sync Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 每天逐一读取已启用的核心 AI X 账号和 YouTube 频道，自动发布可核验的 AI 观点，并在后台解释每个来源当天的结果。

**Architecture:** 与 `autoCrawler` 的 08:00 人物轮询、`topicWatchScheduler` 的私人话题彻底分开。新 PostgreSQL 队列持久化逐源发现进度及独立的候选核验状态；已核验观点通过既有公开入库和去重逻辑发布，后台在现有日志中增加一页。

**Tech Stack:** 项目既有 Bun、Node 22.12+ 或 24、TypeScript、PostgreSQL/Drizzle、Express、React、`node:test`。不增依赖。

**Spec:** [`docs/superpowers/specs/2026-12-25-core-ai-source-sync-design.md`](../specs/2026-12-25-core-ai-source-sync-design.md) v0.1.1。

## Global Constraints

- 北京时间每天 **08:15**，保留 **08:00** 原轮询；新任务不消耗 15 人名额。首批 **13 个 X 候选、4 个 YouTube 频道候选**均按设计名单，不默认启用、不用机构账号替代个人。首次回溯 **72 小时**。
- 对临时失败最多重试 **3 次，间隔 15 / 60 / 180 分钟**；上游要求等待更久时从其约。YouTube 缺原文在发现后的 **下 3 个自然日每天重查一次**，之后仅允许手动重核。
- 只读平台正式授权接口和可核验公开原文，不使用登录态、未授权字幕、非官方回退或泛搜索来填补官方调用失败。凭据、真实上游调用及费用须先获批准。两平台独立开关，默认均关；不得擅自推送、配置或上线。
- 候选安全保存后才能前移发现进度；原话、发言人、日期、AI 相关性核验通过才发，无人工审批；不改短信登录、个人话题、原轮询模式或已发布观点。
- 本计划中的运行命令用于后续执行者。遵照 README 先用 `bun run node -p "process.version + ' ' + process.execPath"` 只读核对项目 Node，再通过 `bun run node --test …` 执行 TS 测试。只连专用隔离测试库，未提供则数据库验收未通过，不视为已测。

## Review Focus

- A：服务超时重启并失去租约后，旧进程不能推进游标或覆盖新进程结果。→ 任务 1。
- B：YouTube 播放列表页返回重复、私有或预告视频，不能提前结束分页或把视频当成已发布观点。→ 任务 2。
- C：某来源 429 到第二天才允许重试，不能占用其他来源的机会，也不能无限等待一个来源。→ 任务 3。
- D：旧采访重新剪辑上传、主持人转述嘉宾、逐字稿后补，分别验证日期、归属与重核行为。→ 任务 4。
- E：管理员快速切换日期，迟到的旧日期响应不得覆盖新结果；非管理员不能读失败原因或补跑。→ 任务 5。

## File Map

| 位置 | 职责 |
|---|---|
| `src/types/coreSourceSync.ts`、`src/lib/coreSourceCatalog.ts` | 共用 DTO、状态、首批候选名册，无凭据、无猜测平台 ID。 |
| `src/db/coreSourceSyncMigrations.ts`、`src/db/coreSourceSyncRepository.ts` | 增量建表、逐源日志、来源配置、租约和状态迁移。 |
| `src/lib/coreSourceConnectors.ts`、`src/lib/coreSourceSyncScheduler.ts` | X／YouTube 授权发现适配、持久化任务执行和定时。 |
| `src/lib/coreSourceVerification.ts`、`src/lib/crawlPublication.ts` | 原文验证、自动发布和公共去重事务；旧 `autoCrawler.ts` 复用后一模块。 |
| `src/routes/coreSourceSync.ts`、`src/components/CoreSourceSyncRunLog.tsx`、`AutoCrawlPanel.tsx` | 现有管理员入口的配置、逐源日志和重试操作。 |
| `server.ts`、`.env.example`、`README.md` | 整合服务、写明默认关闭、灰度及验收规则。 |

### Task 1：来源名册、迁移与两类持久化队列

**Files:** 新建 `src/types/coreSourceSync.ts`、`src/lib/coreSourceCatalog.ts`、`src/db/coreSourceSyncMigrations.ts`、`src/db/coreSourceSyncRepository.ts`、`tests/coreSourceSyncPostgres.test.ts`。

**Interfaces:** `CorePlatform = 'x' | 'youtube'`；`CoreSource` 包含名册键、展示名、`platformId: string | null`、`leaderId: string | null`、`state: 'unconfigured' | 'enabled' | 'paused'` 和授权核验状态（不含凭据）。`DiscoveredItem` 包含 `platform`、`contentId`、`sourceUrl`、`uploadedAt: string`（ISO）、作者平台 ID、发现所需元数据；不得把 `uploadedAt` 当作演讲日期。`CoreSourceSyncRepository(pool: Pool)` 提供 `ensureReady(): Promise<void>`、`enqueueDay(day: string, platforms: CorePlatform[]): Promise<number>`、`claimDue(now: Date): Promise<DiscoveryLease | null>`、`commitDiscovery(lease: DiscoveryLease, items: DiscoveredItem[], nextCursor: string | null, complete: boolean): Promise<boolean>`、`markDiscoveryFailure(lease: DiscoveryLease, code: FailureCode, nextAt: Date | null): Promise<boolean>`；`DiscoveryLease` 含 `source`、`runId`、`day`、`leaseToken`、`cursor: string | null`、`attempt`。

- [ ] 写回归断言：`catalog_has_13_x_and_4_youtube_all_inactive`；`double_enqueue_creates_one_run_per_source_day`；`incomplete_keeps_previous_cursor`；`write_rollback_keeps_cursor_and_old_rows`；`stale_lease_cannot_commit_after_reclaim`。专用 `CORE_SOURCE_SYNC_TEST_DATABASE_URL` 下，每测用独立 schema，两个仓储模拟竞争，断言 `commitDiscovery` 旧租约返回 `false`。
- [ ] 跑 `bun run node --test tests/coreSourceSyncPostgres.test.ts`；在有隔离库时看到新接口／行为缺失的预期失败，不用跳过代替红灯。
- [ ] 实现名册和三类表 `core_sync_sources`、`core_sync_runs`、`core_sync_candidates`。迁移幂等，不覆盖管理员绑定；确定启停前要求平台 ID、归属、权限已核验，X 还要求个人档案。配置只修改名册内条目；使用旧的管理员人物入口处理确需新建的指定人物。`UNIQUE(source_id, scheduled_day)`、`UNIQUE(platform, content_id)`；用带超时的持久化租约与行锁防多实例重复领取，同一信源不同计划日不能同时执行，领取时读取最新已提交游标；首次窗口从首次执行时冻结，失败重试不能缩短窗口。一个短事务保存候选、更新计数和完整发现进度；部分保存可以保留已确认候选而不推进游标。重复发现不覆盖已核验候选；发布计数仍按观点而不是内容计。
- [ ] 重跑同一测试；迁移、重复入队、回滚、过期租约和游标回归全通过且未跳过，再本地提交 `feat: persist core source sync state`。

### Task 2：官方账号／频道增量发现

**Files:** 新建 `src/lib/coreSourceConnectors.ts`、`tests/coreSourceConnectors.test.ts`。

**Interfaces:** `DiscoveryWindow = { cursor: string | null; now: Date; initialSince: Date; maxPages: number }`；`DiscoveryResult = { items: DiscoveredItem[]; nextCursor: string | null; complete: boolean; failure?: { code: FailureCode; retryAfterMs?: number } }`；`createCoreSourceConnector(platform: CorePlatform, options: { credential?: string; fetchImpl?: typeof fetch }): { discover(source: CoreSource, window: DiscoveryWindow): Promise<DiscoveryResult> }`。

- [ ] 写夹具断言：`x_reads_timeline_by_user_id_without_search`（原创、带本人文字引用、回复保留，纯转发和非该 ID 的内容不入候选）；`youtube_reads_uploads_by_stable_channel_id`（重复只算一个，私有、预告与未开始直播不作为公开视频）；`truncated_pages_never_report_complete`；`missing_credentials_makes_no_request`；`retry_after_does_not_leak_secrets`；`initial_window_is_72h`。
- [ ] 跑 `bun run node --test tests/coreSourceConnectors.test.ts`，验证新用例先红。
- [ ] 实现 X 用户时间线，以已确认最大帖 ID 作增量游标，按官方访问计划处理限流、分页和提供方保留上限。YouTube 用 `channels.list` 获取上传播放列表、`playlistItems.list` 枚举上传、用 `videos.list` 批量核实公开性和视频状态；按固定边界分页，不假设视频日期严格排序，去重后保留稳定 ID。上传列表发现缺口、游标在可读范围之外或额度用完时回 `complete: false`；首次空结果也需证明查询完整。两适配器仅向对应官方 API 发送凭据，设置超时，返回有限错误代码，不记录原始上游错误或密钥。
- [ ] 重跑同一测试；两平台夹具、缺凭据、分页及限流用例全通过，再本地提交 `feat: add official core source connectors`。

### Task 3：每日调度、限额与断点补跑

**Files:** 新建 `src/lib/coreSourceSyncScheduler.ts`、`tests/coreSourceSyncScheduler.test.ts`；修改 `src/types/coreSourceSync.ts`（补充 `FailureCode` 如任务 1 尚无完整枚举）。

**Interfaces:** `runCoreSourceTick(now: Date, deps: CoreSourceTickDeps): Promise<void>`；`CoreSourceTickDeps` 注入仓储、已授权的平台开关、平台适配器及每平台请求预算；`createCoreSourceScheduler(deps: CoreSourceTickDeps): { start(): void; wake(): void; stop(): void }`。`FailureCode` 统一使用 `missing_credentials | unauthorized | rate_limited | timeout | upstream | incomplete | write_failed`。

- [ ] 写假时钟断言：08:14:59 不入队；08:15:00 与同日 10:00 启动可补建、重复 tick 不新增；两来源分别产生 `no_updates` 与 `failed`；安全重试 15/60/180 分钟，无第四次，`Retry-After` 更长优先且不阻塞其他源。跨日从上次完整游标续拉；对应尚未满额的当日任务仍可继续。
- [ ] 跑 `bun run node --test tests/coreSourceSyncScheduler.test.ts`；新增行为先红。
- [ ] 调度复用 `publicationDate`、`beijingDayBounds`，不用机器本地时区。异步工作逐源领取，隔离平台预算与重试；每个 tick 设上限，避免占满数据库连接或阻塞旧任务。未授权的平台不开调度；如已开平台缺凭据，给已启用来源记录错误而非「无更新」，绝不试探接口。分页不完整与已保存一部分候选可同时成立；补跑沿用同一日志主键及原计划日，标出实际尝试时间。
- [ ] 重跑同一测试并回归 `tests/autoCrawl.test.ts`、`tests/topicWatchScheduler.test.ts`；全通过再本地提交 `feat: schedule bounded daily core source sync`。

### Task 4：可公开核验的证据、重核与幂等发布

**Files:** 新建 `src/lib/coreSourceVerification.ts`、`src/lib/crawlPublication.ts`、`tests/coreSourceVerification.test.ts`；修改 `src/db/coreSourceSyncRepository.ts`、`src/lib/autoCrawler.ts`、`tests/autoCrawlHarness.ts`，补 `tests/coreSourceSyncPostgres.test.ts`。

**Interfaces:** `verifyCoreSourceCandidate(item: DiscoveredItem, deps: VerificationDeps): Promise<VerificationResult>`；`VerificationResult` 区分 `verified`（含 `CandidateViewpointInput[]`、证据位置）、`missing_evidence`（带原因）、`out_of_scope`、`retryable`。仓储添加 `claimVerification(now: Date): Promise<VerificationLease | null>`、`finishVerification(lease: VerificationLease, result: VerificationResult): Promise<boolean>`；`runCoreVerificationTick(now: Date, deps: CoreVerificationTickDeps): Promise<void>`。抽出既有 `publishCandidateViewpoint(tx, params: CandidateViewpointInput, embedding: number[] | null): Promise<CandidatePublication>`、`findPublishedStatement`，保留原入口行为；由新路径持同一个 `sourceIngestionLock` 在同一事务写候选审计与公开记录，`embedding` 传 `null`。

- [ ] 写断言：可归属 X 公开原帖可发；不同作者、私有或无公开原文的 X 帖子不得发；旧采访重发保留可核验原发言日；仅简介／主持人转述／无发言人标识不得发；非 AI 帖标 `out_of_scope`；缺字幕的视频在次日起 3 天各重查一次并能在后补时发布；未建档嘉宾留线索。PG 断言核验失败不回退发现游标、失败事务不留下孤儿记录、同来源同原话跨旧任务去重，复跑不重复而不同原话可以分别发布。
- [ ] 跑 `bun run node --test tests/coreSourceVerification.test.ts tests/coreSourceSyncPostgres.test.ts tests/autoCrawl.test.ts`，新断言先红。
- [ ] X 正文、作者 ID 和日期对照公开原帖，不以私有数据、引用他人的文字或搜索摘要作证。YouTube 仅查可关联该视频的发布方公开逐字稿，或者在已获相应编辑权限时用官方字幕路径；用严格来源校验与现有安全公开读取，不允许候选正文指定任意抓取地址。核验证据含公开 URL、发言日、明确发言人及可核实时间戳；模型只能辅助提取和判定相关性，摘录须从证据验证，缺已批准分析服务保留线索，绝不自行消费新额度。
- [ ] 实现核验租约、证据／重试状态及事务发布：依赖任务 3 的临时失败重试口径；按北京时间仅调度发现后 D+1、D+2、D+3 各一次缺原文重查。任何获准的延迟重试不能创建并行核验。只在发布事务提交后触发公共缓存刷新，公开筛选继续用原有来源与日期口径。
- [ ] 重跑同一测试；旧轮询回归、隔离库事务和核验证据用例全通过，再本地提交 `feat: verify and publish core source viewpoints`。

### Task 5：后台日志、启停与补跑

**Files:** 新建 `src/routes/coreSourceSync.ts`、`src/components/CoreSourceSyncRunLog.tsx`、`tests/coreSourceSyncRoutes.test.ts`、`tests/core-source-sync-journeys.cjs`；修改 `src/components/AutoCrawlPanel.tsx`、`src/types/coreSourceSync.ts`、`src/db/coreSourceSyncRepository.ts`。

**Interfaces:** `createCoreSourceSyncAdminRouter(repo: CoreSourceSyncAdminRepo, wake: () => void): Router`；在 `/api/admin/core-source-sync` 下提供 `GET /sources`、`PATCH /sources/:id`、`GET /logs?date=YYYY-MM-DD&page=1`、`POST /runs/:id/retry`、`POST /candidates/:id/recheck`。`CoreSourceSyncAdminRepo` 注入对应的 `listSources`、`updateSource`、`listRunLogs`、`scheduleRetry`、`scheduleRecheck`；`listRunLogs(day: string, page: number): Promise<CoreRunLogPage>`，DTO 含状态、起止时间、重试、发现／重复／发布／缺证据计数及候选结果；候选明细分别显示 `sourceDay`、`ingestedDay`，有发布记录时提供观点详情，不含授权数据。

- [ ] 写路由及浏览器夹具断言：匿名 401、普通成员 403、无效日期 400、未核对 X 或缺绑定启用 409、重复补跑不新建日任务、平台关闭时不可补跑、响应 `private, no-store`。UI 断言「未执行」／「无更新」／「部分完成」／「采集失败」可区分，切日期丢弃晚响应，跨日重试同时展示原计划日及实际时间。
- [ ] 跑 `bun run node --test tests/coreSourceSyncRoutes.test.ts` 和构建后的 `bun run node --test tests/core-source-sync-journeys.cjs`；浏览器夹具沿用 `tests/workspace-journeys.cjs` 的本地 `BROWSER_BIN`、已存在的 `playwright-core`（如需要以 `NODE_PATH` 暴露）与 HTTP 拦截，不安装到项目依赖中。行为缺失时先红。
- [ ] 复用 `requireAdmin` 与现有授权请求方式；分页稳定且错误消息脱敏。在「每日抓取同步日志」现有类型切换增加「定向采集」，按北京日期显示来源、遗漏原因、下一次重试和独立的发现／发布计数，加载失败保留可恢复状态。补跑和重核只写任务，不从 HTTP 请求直接调用上游；暂停保留历史、停止新领取。
- [ ] 重跑同一组测试；未授权访问和状态场景均通过，再本地提交 `feat: show per-source sync logs in admin`。

### Task 6：服务接线、回归与发布门禁

**Files:** 修改 `server.ts`、`.env.example`、`README.md`；扩展 `tests/production-delivery.cjs` 和 `tests/coreSourceSyncScheduler.test.ts`。

**Interfaces:** 独立开关 `CORE_SOURCE_X_ENABLED=0`、`CORE_SOURCE_YOUTUBE_ENABLED=0`，服务端凭据 `X_BEARER_TOKEN`、`YOUTUBE_DATA_API_KEY`；设显式获准请求预算为上限，预算缺失／为 0 不发请求。YouTube 发现试运行与公开发布独立开关 `CORE_SOURCE_YOUTUBE_PUBLISH_ENABLED=0`，后者开启前须通过真实样本验收。任何配置默认不产生新增费用。

- [ ] 写断言：默认启动不发上游请求，旧调度不受影响；两平台可独立启用，试运行只保存 YouTube 线索，公开 API 和工作台都不把试运行候选展示为观点。
- [ ] 跑 `bun run node --test tests/coreSourceSyncScheduler.test.ts tests/production-delivery.cjs`（生产交付测试前已有可用本地构建），确认缺接线的新行为先红。
- [ ] 在 `server.ts` 挂载路由于 API 404 之前，启动侦听后接新调度，迁移失败只报新模块不可用，不中断人物与话题任务。文档写清附加开关、回滚只关闭新调度、仅后台试运行的状态，以及按账号／频道和已发观点核对首个真实定时日的方法。
- [ ] 执行 `bun run lint`、`bun run build`、`bun run node --test src/lib/*.test.ts tests/*.test.ts`（隔离库回归不应跳过）、`bun run node --test tests/production-delivery.cjs tests/core-source-sync-journeys.cjs`；保留退出码和结果。通过后本地提交 `feat: wire core source sync behind opt-in flags`。
- [ ] **仅获明确联调授权后**：隔离环境验证每个平台真实账号或频道、凭据和额度。X 至少一条真实原帖验证从发现到公开流；YouTube 至少一个获准首批频道的公开视频用合规原文跑通公开流。仅发现视频可另经授权试运行，不算观点采集上线。**仅获明确上线授权后**按平台启用，首个真实定时日核对启用名册和逐源日志；未开通和未验证项目单列，不承诺每日都有新增。
