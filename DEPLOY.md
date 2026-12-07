# 部署到 bo.anti.beer（Railway 运行手册）

本应用是「常驻 Express 后端 + PostgreSQL + 后台每日抓取调度 + Vite/React 前端」，适合 Railway 这类常驻容器平台（不适合纯静态/Serverless）。代码与多阶段 `Dockerfile` 已就绪并推送到 `origin/main`。

## 0. 三个前置条件（需账号持有人完成，Agent 无法代办）

1. **Railway 计费**：当前账号 `cairui1022@gmail.com` 处于试用态（`state=INACTIVE`、未绑定支付方式、$5 试用额度、剩余约 8 天）。新建项目/数据库会被 `Free plan resource provision limit exceeded` 拦截（连空项目都无法创建）。需在 Railway 绑定支付方式升级 **Hobby（$5/月）** 解除资源开通限制，部署才能长期稳定运行。
2. **GEMINI_API_KEY**：AI 投研检索与「每日自动抓取 X / 各媒体平台」必需。未配置时浏览/账号功能可用，但不会抓取新数据。
3. **DNS**：`bo.anti.beer` 目前无解析记录，需要在 `anti.beer` 的 DNS 服务商处添加 Railway 给出的 CNAME/TXT 记录。

## 1. 创建项目与数据库

```bash
railway login                      # 已登录可跳过
railway init --name bigoldsaid     # 创建项目并关联当前目录
railway add --database postgres    # 添加 PostgreSQL
railway add --service bigoldsaid   # 创建应用服务
railway service link bigoldsaid    # 关联应用服务
```

## 2. 配置应用服务环境变量

`AUTH_SESSION_SECRET` 生产必须 ≥32 字符且所有实例一致；`ADMIN_PASSCODE` 用于 `/admin` 管理端登录。
`${{Postgres.*}}` 是 Railway 变量引用，按实际 Postgres 服务名调整（默认服务名即 `Postgres`）。

```bash
railway variable set NODE_ENV=production
railway variable set AUTH_SESSION_SECRET='<≥32位固定随机串>'
railway variable set ADMIN_PASSCODE='<管理端口令>'
railway variable set APP_URL='https://bo.anti.beer'
railway variable set GEMINI_API_KEY='<你的 Gemini Key>'
railway variable set SQL_HOST='${{Postgres.PGHOST}}'
railway variable set SQL_PORT='${{Postgres.PGPORT}}'
railway variable set SQL_DB_NAME='${{Postgres.PGDATABASE}}'
railway variable set SQL_USER='${{Postgres.PGUSER}}'
railway variable set SQL_PASSWORD='${{Postgres.PGPASSWORD}}'
```

> 私网默认端口 5432；代码已支持 `SQL_PORT`/`PGPORT`，无需改代码。Google 登录如需启用，另需 Firebase 服务账号凭证（`GOOGLE_APPLICATION_CREDENTIALS`）；手机号+密码登录与管理端口令登录仅依赖 `AUTH_SESSION_SECRET`，开箱即用。

## 3. 初始化数据库表结构（关键，不可跳过）

应用启动只做「增量列 + 样本数据」，**基础表必须先用 drizzle-kit 创建**，否则 `/api/leaders` 等会 500。
首次部署后，进入应用容器执行一次（私网可达、`ssl:false` 即可；空库建表为非交互，无需 `--force`）：

```bash
railway ssh --service bigoldsaid
# 容器内：
SQL_ADMIN_USER="$SQL_USER" SQL_ADMIN_PASSWORD="$SQL_PASSWORD" \
  node_modules/.bin/drizzle-kit push --config src/db/drizzle.config.ts
```

`SQL_HOST`/`SQL_DB_NAME` 已在环境变量中。建表成功后重启服务，应用会自动补齐增量列并写入 16 位大佬样本数据。

## 4. 部署与域名

```bash
railway up --detach --yes          # 上传本地代码并部署（含全部修复）
railway domain                     # 生成 Railway 临时域名，先验证可用
railway domain bo.anti.beer        # 添加自定义域名，返回需配置的 DNS 记录
```

把返回的 **CNAME**（及校验用 **TXT**）记录添加到 `anti.beer` 的 DNS。证书签发后即可通过 `https://bo.anti.beer` 访问。

## 5. 验收

- `GET /` 返回 200（SPA）。
- `GET /api/leaders` 返回 200 且含样本大佬（说明建表+种子成功）。
- `/admin` 用 `ADMIN_PASSCODE` 可登录。
- 配置 `GEMINI_API_KEY` 后，自动抓取默认 `auto_publish`（抓取即更新、跳过审核），每日 08:00（UTC+8）调度覆盖 X 与各媒体平台；仅原话校验失败者进入待审队列。失败当日自动重试，重启清理僵尸任务。

## 6. 回归

- 纯逻辑：`node --test src/lib/*.test.ts tests/*.test.ts`（77 通过）。
- 构建/类型：`bun run build`、`bun run lint`。
