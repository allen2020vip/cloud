# 艾伦云储存

艾伦云储存是一个多用户私有文件存储平台。文件通过预签名 URL 从浏览器直传 S3 兼容对象存储，应用服务器只负责认证、权限、配额、元数据和分享策略。

## 功能

- 邮箱注册登录、Argon2id 密码哈希与安全 Cookie 会话
- MariaDB 用户隔离、存储配额和文件元数据
- MinIO、Cloudflare R2、AWS S3 等 S3 兼容对象存储
- 多文件拖放上传、进度、校验、失败反馈与临时下载链接
- 可过期、可选密码和下载次数限制的分享链接
- 细粒度 Bearer API Key 与 OpenAPI 3.1 文档
- 中文/英文界面、深色/浅色/跟随系统、移动端适配

## 本地启动

### 1. 配置环境

```powershell
Copy-Item .env.example .env
```

生产环境必须替换 `AUTH_SECRET`、数据库密码和 S3 凭据。

### 2. 启动 MariaDB 与 MinIO

```powershell
docker compose up -d
```

MinIO 控制台位于 `http://localhost:9001`，本地默认账号来自 `.env.example`。

### 3. 初始化数据库并启动 Web

```powershell
npm install
npm run db:generate
npm run db:push
npm run dev
```

打开 `http://localhost:3000`，注册账号后即可上传文件。

## 验证

```powershell
npm run check
npm run build
```

## API

OpenAPI JSON 位于 `/api/openapi`。创建 API Key 后使用 Bearer 认证：

```bash
curl http://localhost:3000/api/v1/files \
  -H "Authorization: Bearer aeth_your_key"
```

核心端点：

- `POST /api/v1/uploads` 创建预签名上传会话
- `POST /api/v1/uploads/complete` 校验并确认上传
- `GET /api/v1/files?q=&folderId=&cursor=&limit=&trash=` 搜索和分页获取文件
- `PATCH|DELETE /api/v1/files/{id}` 重命名、移动、恢复或软删除
- `POST /api/v1/files/batch` 批量移动、恢复或软删除
- `GET|POST /api/v1/folders` 浏览或创建文件夹
- `PATCH|DELETE /api/v1/folders/{id}` 移动、重命名或删除空文件夹
- `POST /api/v1/files/{id}/download` 创建临时下载链接
- `GET|POST /api/v1/shares` 管理分享链接
- `PATCH|DELETE /api/v1/shares/{id}` 启停或删除分享链接
- `GET|POST /api/v1/api-keys` 管理 API Key
- `DELETE /api/v1/api-keys/{id}` 撤销 API Key

## 生产部署

项目使用 Next.js standalone 输出。生产环境运行前执行 `npm run db:migrate`，开发环境可使用 `npm run db:push`，并保证 S3 Bucket 为私有读写。反向代理应启用 HTTPS，`APP_URL` 应设置为公开域名。

### 服务器拉取仓库代码

服务器使用 Node.js 22 和 PM2 时，在服务器终端执行以下命令。首次部署使用克隆命令，后续更新从 `main` 分支拉取最新代码。

首次部署：

```bash
mkdir -p /www/wwwroot/cloud.allencn.cn
cd /www/wwwroot/cloud.allencn.cn
git clone https://github.com/allen2020vip/cloud.git app
cd app
```

后续更新：

```bash
cd /www/wwwroot/cloud.allencn.cn/app
git status
git pull origin main
```

如果 `git status` 显示服务器存在本地修改，先保存修改，再拉取仓库代码：

```bash
cd /www/wwwroot/cloud.allencn.cn/app
git stash push -u -m "server-local-before-update"
git pull origin main
git stash pop
```

拉取代码后重新安装依赖、生成 Prisma Client、执行生产迁移并构建 standalone 应用：

```bash
export PATH=/www/server/nodejs/v22.12.0/bin:$PATH
hash -r
npm ci
npm run db:generate
npm run db:migrate
npm run build
```

如果服务器是 EL8/CentOS 8 等使用旧版 glibc 的系统，`argon2` 的预编译文件可能报 `GLIBC_2.34 not found`。不要手动升级系统 glibc，应在服务器上使用本机工具链重新编译 `argon2`，然后清理并重建 standalone 输出：

```bash
cd /www/wwwroot/cloud.allencn.cn/app
export PATH=/www/server/nodejs/v22.12.0/bin:$PATH
export PYTHON=/usr/bin/python3.9
export npm_config_build_from_source=true
rm -rf node_modules/argon2/build
npm rebuild argon2 --build-from-source
node -e "require('argon2'); console.log('argon2 source build ok')"
rm -rf .next
npm run build
node -e "require('./.next/standalone/node_modules/argon2'); console.log('standalone argon2 ok')"
```

如果缺少编译工具，先执行 `dnf install -y python39 gcc gcc-c++ make`。只有依次看到 `argon2 source build ok` 和 `standalone argon2 ok` 后才重启应用。

构建完成后使用 standalone server 启动应用，不要使用 `npm start`：

```bash
pm2 delete cloud-storage 2>/dev/null || true
HOSTNAME=127.0.0.1 PORT=3000 NODE_ENV=production \
pm2 start /www/server/nodejs/v22.12.0/bin/node \
  --name cloud-storage \
  --cwd /www/wwwroot/cloud.allencn.cn/app \
  -- .next/standalone/server.js
pm2 save
```

数据库使用 MariaDB 或 MySQL。生产 `DATABASE_URL` 格式为 `mysql://用户名:URL编码后的密码@127.0.0.1:3306/aether_drive`。在宝塔创建数据库后，为该用户授予对应库的全部权限；项目的初始迁移只可应用到空数据库。此前基于 PostgreSQL 的数据库不能直接执行该迁移，必须先完成独立的数据导出与转换。

当 Web 服务与对象存储位于 Docker 私网时，`S3_ENDPOINT` 应填写服务端可访问的内部地址（例如 `http://minio:9000`），`S3_PUBLIC_ENDPOINT` 应填写浏览器可访问的公开地址（例如 `https://files.example.com`）。预签名 URL 会使用公开地址，校验和删除操作使用内部地址。