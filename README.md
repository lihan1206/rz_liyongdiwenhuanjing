# 低温环境充气真空夹层藏冷冷源保温舱控制系统

## 技术栈
- 前端：React + TypeScript + Ant Design + ECharts
- 后端：FastAPI + SQLAlchemy + Pydantic
- 数据库：PostgreSQL
- 部署：Docker + docker compose

## 启动方式
1. 确保 Docker Desktop 已启动。
2. 在项目根目录执行：

```bash
docker compose up --build
```

3. 等待前端和后端容器启动完成后访问：
- 前端：http://localhost:3000
- 后端健康检查：http://localhost:8000/api/health
- 后端接口文档：http://localhost:8000/docs

## 默认账号
- 用户名：admin
- 密码：123456

## 说明
- 项目使用真实数据库读写，不包含 Mock 数据流程。
- 后端启动时会自动创建基础表并初始化演示数据，保证页面打开后就能看到内容。
- 所有界面文案均为中文。
