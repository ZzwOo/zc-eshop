#!/bin/bash
set -e

# 默认数据库连接参数
DB_HOST=${DB_HOST:-mysql}
DB_PORT=${DB_PORT:-3306}
DB_USER=${DB_USER:-root}
DB_PASSWORD=${DB_PASSWORD:-root}

# 等待 MySQL 就绪
echo "⏳ 等待 MySQL 就绪 (${DB_HOST}:${DB_PORT})..."
for i in {1..60}; do
    if nc -z "$DB_HOST" "$DB_PORT"; then
        echo "✅ MySQL 已就绪"
        break
    fi
    echo "   等待中... ($i/60)"
    sleep 1
done

# 额外等待 2 秒，确保 MySQL 完全接受连接
sleep 2

# 执行 Django 迁移（数据库已用 SQL 初始化，这里只做 fake 标记）
echo "🔄 执行 Django 迁移..."
python manage.py migrate --fake-initial || true

# 执行启动命令
echo "🚀 启动 Django 服务..."
exec "$@"
