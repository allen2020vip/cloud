@echo off
setlocal EnableExtensions
chcp 65001 >nul

set "REPO_URL=https://github.com/allen2020vip/cloud.git"
set "REMOTE_NAME=origin"
set "TARGET_BRANCH=main"

cd /d "%~dp0" || goto :error

echo [1/8] 检查 Git 环境...
where git >nul 2>&1 || (
    echo 错误：未检测到 Git，请先安装 Git for Windows。
    goto :error
)

echo [2/8] Configuring Git user identity...
git config --global user.name "allen2020vip"
if errorlevel 1 goto :error
git config --global user.email "allen2020vip@163.com"
if errorlevel 1 goto :error

git rev-parse --is-inside-work-tree >nul 2>&1 || (
    echo [3/8] 初始化本地 Git 仓库...
    git init || goto :error
)

echo [4/8] 配置远程仓库...
git remote get-url "%REMOTE_NAME%" >nul 2>&1
if errorlevel 1 (
    git remote add "%REMOTE_NAME%" "%REPO_URL%" || goto :error
) else (
    git remote set-url "%REMOTE_NAME%" "%REPO_URL%" || goto :error
)

echo [5/8] 暂存项目文件...
git add -A || goto :error

set "COMMIT_MESSAGE=%~1"
if not defined COMMIT_MESSAGE set "COMMIT_MESSAGE=Update project"

git diff --cached --quiet
if errorlevel 1 (
    echo [6/8] 创建提交...
    git commit -m "%COMMIT_MESSAGE%" || goto :error
) else (
    echo [6/8] 没有需要提交的新改动，继续推送现有提交...
)

echo [7/8] 同步远程分支...
git branch -M "%TARGET_BRANCH%" || goto :error

git ls-remote --exit-code --heads "%REMOTE_NAME%" "%TARGET_BRANCH%" >nul 2>&1
if errorlevel 128 goto :sync_error
if not errorlevel 2 (
    git fetch --prune "%REMOTE_NAME%" "%TARGET_BRANCH%" || goto :sync_error

    git merge-base "%TARGET_BRANCH%" "%REMOTE_NAME%/%TARGET_BRANCH%" >nul 2>&1
    if errorlevel 1 (
        echo 检测到首次同步，合并远程已有内容...
        git merge "%REMOTE_NAME%/%TARGET_BRANCH%" --allow-unrelated-histories -X ours --no-edit || goto :merge_error
    ) else (
        git merge "%REMOTE_NAME%/%TARGET_BRANCH%" --no-edit || goto :merge_error
    )
)

echo [8/8] 推送到 %REPO_URL% ...
git push -u "%REMOTE_NAME%" "%TARGET_BRANCH%" || goto :push_error

echo.
echo 上传完成。
goto :end

:sync_error
echo.
echo 无法获取远程分支，请检查网络和 GitHub 登录状态。
goto :error

:merge_error
echo.
echo 远程内容与本地文件存在冲突，已停止推送，请先处理 Git 冲突。
goto :error

:push_error
echo.
echo 推送失败，请检查仓库写入权限和 GitHub 登录状态。
goto :error

:error
echo.
echo 操作未完成，请根据上方错误信息处理。
pause
exit /b 1

:end
pause
exit /b 0