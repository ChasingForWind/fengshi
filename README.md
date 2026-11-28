# 缝时 TimeGap

微信小程序 + Java（DeepSeek）AI 规划 Demo。

- `miniprogram/`：微信小程序前端  
- `server/`：Spring Boot 规划代理（DeepSeek + 规则兜底）  
- `docs/superpowers/`：产品设计与实现计划  

远程仓库：`git@github.com:ChasingForWind/fengshi.git`

## 后端（Java）

### 服务器一键部署（推荐）

```bash
git clone git@github.com:ChasingForWind/fengshi.git
cd fengshi
chmod +x server/deploy.sh server/stop.sh
cp server/.env.example server/.env
# 编辑 server/.env，填入 FENGSHI_DEEPSEEK_API_KEY

./server/deploy.sh          # 编译 + 后台启动
# ./server/stop.sh          # 停止
# tail -f server/target/fengshi-plan.log
```

依赖：JDK 17+、Maven 3.8+。脚本会打包 jar、释放旧进程、后台启动并探测 `POST /api/v1/plan`。

### 本机开发

```bash
cd server
# Windows PowerShell
$env:FENGSHI_DEEPSEEK_API_KEY="你的DeepSeek密钥"
mvn spring-boot:run
```

- 默认端口：`8080`  
- 接口：`POST /api/v1/plan`  
- 无 Key 或模型失败时自动 **规则兜底**（大块后均分微任务），仍返回可用 slots  

## 小程序

1. 用微信开发者工具打开**本仓库根目录**（含 `project.config.json`）  
2. AppID 可用测试号 / `touristappid`  
3. **详情 → 本地设置**：勾选「不校验合法域名…」  
4. 本地联调确认 `miniprogram/config.js` 中 `AI_BASE_URL` 为 `http://127.0.0.1:8080`  
5. 真机预览改为电脑局域网 IP，例如 `http://192.168.x.x:8080`  

## 试用路径

1. 首页录入大块 / 微任务  
2. 点 **AI 规划**（需后端已启动）→ 直接更新新增任务时段  
3. **任务浏览**查看时间轴（大块淡绿 / 微任务青灰）  
4. 开始 / 完成；大块进行中可叠加微任务  

## 设计文档

- 产品：`docs/superpowers/specs/2026-11-28-fengshi-mvp-v0-design.md`  
- AI 规划实现计划：`docs/superpowers/plans/2026-11-28-fengshi-ai-plan-deepseek.md`  
