@echo off
setlocal EnableExtensions
chcp 65001 >nul

set "REPO_URL=https://github.com/allen2020vip/cloud.git"
set "REMOTE_NAME=origin"
set "TARGET_BRANCH=main"

cd /d "%~dp0" || goto :error

echo [1/7] 检查 Git 环境...
where git >nul 2>&1 || (
    echo 错误：未检测到 Git，请先安装 Git for Windows。
    goto :error
)

echo [2/7] Configuring Git user identity...
git config --global user.name "allen2020vip"
if errorlevel 1 goto :error
git config --global user.email "allen2020vip@163.com"
if errorlevel 1 goto :error

git rev-parse --is-inside-work-tree >nul 2>&1 || (
    echo [3/7] 初始化本地 Git 仓库...
    git init || goto :error
)

echo [4/7] 配置远程仓库...
git remote get-url "%REMOTE_NAME%" >nul 2>&1
if errorlevel 1 (
    git remote add "%REMOTE_NAME%" "%REPO_URL%" || goto :error
) else (
    git remote set-url "%REMOTE_NAME%" "%REPO_URL%" || goto :error
)

echo [5/7] 暂存项目文件...
git add -A || goto :error

set "COMMIT_MESSAGE=%~1"
if not defined COMMIT_MESSAGE set "COMMIT_MESSAGE=Update project"

git diff --cached --quiet
if errorlevel 1 (
    echo [6/7] 创建提交...
    git commit -m "%COMMIT_MESSAGE%" || goto :error
) else (
    echo [6/7] 没有需要提交的新改动，继续推送现有提交...
)

echo [7/7] 推送到 %REPO_URL% ...
git branch -M "%TARGET_BRANCH%" || goto :error
git push -u "%REMOTE_NAME%" "%TARGET_BRANCH%" || goto :push_error

echo.
echo 上传完成。
goto :end

:push_error
echo.
echo 推送失败。请确认：
echo   1. 当前 GitHub 账号有 cloud 仓库写入权限；
echo   2. 已通过 Git Credential Manager 或浏览器完成登录；
echo   3. 远程 main 分支没有本地缺少的提交。
goto :error

:error
echo.
echo 操作未完成，请根据上方错误信息处理。
pause
exit /b 1

:end
pause
exit /b 0