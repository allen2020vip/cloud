# Nginx 配置说明
#
# 重要：主站和文件域名是宝塔中的两个独立站点，不能把下面所有内容粘贴到同一个站点配置文件。
#
# cloud.allencn.cn       -> Next.js 127.0.0.1:3000
# files.cloud.allencn.cn -> MinIO   127.0.0.1:9000
#
# 先完成主站配置。files 子域名必须分两阶段配置，因为证书不存在时不能出现 listen 443 ssl。


# ============================================================
# 一、主站 cloud.allencn.cn 配置
# ============================================================
#
# 宝塔：网站 -> cloud.allencn.cn -> 配置文件
# 将下面这一份 server 配置完整替换主站配置。
# 前提：/www/server/panel/vhost/cert/cloud.allencn.cn/ 下已有主站证书。

server {
    listen 80;
    listen 443 ssl;
    listen 443 quic;
    http2 on;
    server_name cloud.allencn.cn;

    # 宝塔 SSL 证书申请验证目录
    location ^~ /.well-known/ {
        root /www/wwwroot/cloud.allencn.cn;
        allow all;
    }

    if ($server_port = 80) {
        return 301 https://$host$request_uri;
    }

    ssl_certificate /www/server/panel/vhost/cert/cloud.allencn.cn/fullchain.pem;
    ssl_certificate_key /www/server/panel/vhost/cert/cloud.allencn.cn/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    ssl_session_tickets off;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header Alt-Svc 'h3=":443"; ma=86400' always;

    # 禁止访问代码目录中的敏感文件
    location ~ ^/(?:\.env(?:\.|$)|\.git(?:/|$)|\.svn(?:/|$)|\.hg(?:/|$)|\.user\.ini|\.htaccess|README\.md|LICENSE)(?:/|$) {
        return 404;
    }

    # Next.js 页面、API 和静态资源全部转发到 Node.js
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_cache_bypass $http_upgrade;

        proxy_connect_timeout 60s;
        proxy_send_timeout 3600s;
        proxy_read_timeout 3600s;
    }

    access_log /www/wwwlogs/cloud.allencn.cn.log;
    error_log /www/wwwlogs/cloud.allencn.cn.error.log;
}


# ============================================================
# 二、文件域名 files.cloud.allencn.cn：首次申请证书
# ============================================================
#
# 宝塔先新建独立站点：files.cloud.allencn.cn
# 根目录建议：/www/wwwroot/files.cloud.allencn.cn
# DNS 必须先将 files.cloud.allencn.cn 解析到服务器 IP。
#
# 当前报错就是因为 files 子域名的证书还不存在。
# 第一次配置时，只复制下面这一份 HTTP 配置，不要复制最终 HTTPS 配置。
# 宝塔保存配置并确认 nginx -t 通过后，再在宝塔 SSL 页面申请证书。

server {
    listen 80;
    server_name files.cloud.allencn.cn;

    # Let's Encrypt / 宝塔证书验证目录
    location ^~ /.well-known/ {
        root /www/wwwroot/files.cloud.allencn.cn;
        allow all;
    }

    # 其余请求暂时转发到 MinIO
    location / {
        client_max_body_size 5g;
        proxy_pass http://127.0.0.1:9000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto http;
        proxy_request_buffering off;
        proxy_buffering off;
        proxy_connect_timeout 60s;
        proxy_send_timeout 3600s;
        proxy_read_timeout 3600s;
    }

    access_log /www/wwwlogs/files.cloud.allencn.cn.log;
    error_log /www/wwwlogs/files.cloud.allencn.cn.error.log;
}


# ============================================================
# 三、文件域名 files.cloud.allencn.cn：证书申请成功后替换
# ============================================================
#
# 证书申请成功后，在 files.cloud.allencn.cn 的配置文件中，
# 用下面这一份配置替换上面的 HTTP 临时配置。
# 只有确认下列两个文件真实存在后才能保存：
# /www/server/panel/vhost/cert/files.cloud.allencn.cn/fullchain.pem
# /www/server/panel/vhost/cert/files.cloud.allencn.cn/privkey.pem
#
# 如果宝塔实际生成的证书目录不同，以宝塔 SSL 页面显示的路径为准。

server {
    listen 80;
    listen 443 ssl;
    listen 443 quic;
    http2 on;
    server_name files.cloud.allencn.cn;

    # 证书续期验证目录
    location ^~ /.well-known/ {
        root /www/wwwroot/files.cloud.allencn.cn;
        allow all;
    }

    if ($server_port = 80) {
        return 301 https://$host$request_uri;
    }

    ssl_certificate /www/server/panel/vhost/cert/files.cloud.allencn.cn/fullchain.pem;
    ssl_certificate_key /www/server/panel/vhost/cert/files.cloud.allencn.cn/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    ssl_session_tickets off;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header Alt-Svc 'h3=":443"; ma=86400' always;

    # 预签名上传和下载需要大请求体、长超时，并关闭代理缓冲
    client_max_body_size 5g;
    proxy_request_buffering off;
    proxy_buffering off;

    location / {
        proxy_pass http://127.0.0.1:9000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_connect_timeout 60s;
        proxy_send_timeout 3600s;
        proxy_read_timeout 3600s;
    }

    access_log /www/wwwlogs/files.cloud.allencn.cn.log;
    error_log /www/wwwlogs/files.cloud.allencn.cn.error.log;
}


# ============================================================
# 四、服务器检查命令
# ============================================================
#
# 主站 Node.js 检查：
# curl http://127.0.0.1:3000
#
# MinIO 检查：
# curl http://127.0.0.1:9000/minio/health/live
#
# Nginx 配置检查：
# nginx -t
#
# 检查通过后重载：
# systemctl reload nginx
#
# 防火墙只开放 80、443 和 SSH；不要开放 3000、3306、9000、9001。