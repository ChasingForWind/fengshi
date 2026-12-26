# 缝时 TimeGap

微信小程序 + Java（DeepSeek）AI 规划 Demo。

- `miniprogram/`：微信小程序前端  
- `server/`：Spring Boot 规划代理（DeepSeek + 规则兜底），**Docker 部署**  
- `docs/superpowers/`：产品设计与实现计划  

远程仓库：`git@github.com:ChasingForWind/fengshi.git`

## 后端 Docker 部署（推荐）

服务器需安装 **Docker** 与 **Docker Compose**（`docker compose` 或 `docker-compose`）。**不需要**在宿主机装 JDK/Maven。

```bash
git clone git@github.com:ChasingForWind/fengshi.git
cd fengshi
git pull

chmod +x server/deploy.sh server/stop.sh
cp server/.env.example server/.env
# 编辑 server/.env，填入 FENGSHI_DEEPSEEK_API_KEY

./server/deploy.sh
```

成功标志：脚本打印 `deploy OK (Docker)`，且：

```bash
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://127.0.0.1:8080/api/v1/plan \
  -H "Content-Type: application/json" -d '{"tasks":[]}'
# 返回 400 表示服务正常
```

常用命令：

```bash
./server/stop.sh                          # 停止
cd server && docker compose logs -f       # 看日志
cd server && docker compose ps            # 看状态
```

说明：`deploy.sh` 会 `docker compose up -d --build`，用 `Dockerfile` 多阶段构建镜像并后台运行。

### 本机不用 Docker 时

```bash
cd server
$env:FENGSHI_DEEPSEEK_API_KEY="你的密钥"   # PowerShell
mvn spring-boot:run
```

- 接口：`POST /api/v1/plan`  
- 无 Key 或模型失败时自动 **规则兜底**

## 小程序

1. 微信开发者工具打开**本仓库根目录**  
2. AppID 可用测试号 / `touristappid`  
3. **详情 → 本地设置**：勾选「不校验合法域名…」，调试基础库选 `3.5.5`  
4. 打开后进入「录入」。底部三个 Tab：录入、时间表、我的  

事件和设置保存在本机，存储键为 `fengshi_events_v25`、`fengshi_settings_v25`、`fengshi_gap_v25`。旧演示数据键 `fengshi_tasks_v0` 不再读取。

### 语音输入

语音识别使用微信同声传译插件。个人主体小程序无法添加该插件；企业或其他组织主体需要先在小程序后台完成两步：

1. **设置 → 第三方设置 → 插件管理**：添加「微信同声传译」，插件 AppID 为 `wx069ba97219f66d99`
2. **设置 → 服务内容声明 → 用户隐私保护指引**：声明麦克风用途，例如「用于把说话内容转成文字，方便记录事件」

添加后，在微信开发者工具里重新编译。语音识别请用真机调试，开发者工具里的录音经常无法完成识别。若后台显示的插件版本不是 `0.3.6`，把 `miniprogram/app.json` 里的 `WechatSI.version` 改成后台显示的版本。

插件未添加、权限被拒绝或识别失败时，录入页会切回打字。

## 试用路径

1. 在录入页按住说话，或打字后点「识别这句话」，确认类型和字段再保存  
2. 到时间表查看当天安排；择时事件可点「建议时段」，采纳后才落到具体时间  
3. 短时事件可开始填缝倒计时；完成后可在时间表勾选  
4. 我的页查看当天完成数、专注投入和完成率  

## 设计文档

- 产品：`docs/superpowers/specs/2026-11-28-fengshi-mvp-v0-design.md`  
- AI 规划计划：`docs/superpowers/plans/2026-11-28-fengshi-ai-plan-deepseek.md`  
