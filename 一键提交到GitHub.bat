
@echo off
chcp 65001 >nul
setlocal

title cfnew-multiuser-panel 一键上传 GitHub

echo ==========================================
echo       cfnew-multiuser-panel
echo          一键提交并上传 GitHub
echo ==========================================
echo.

cd /d "G:\Github\cfnew-2.0\cfnew-multiuser-panel"

if errorlevel 1 (
    echo [错误] 找不到项目目录！
    pause
    exit /b 1
)

echo [1/4] 检查 Git 状态...
git status
if errorlevel 1 goto ERROR

echo.
echo [2/4] 添加所有文件...
git add -A
if errorlevel 1 goto ERROR

echo.
echo [3/4] 提交代码...

for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd_HH-mm-ss"') do set DATETIME=%%i

git diff --cached --quiet
if not errorlevel 1 (
    echo [提示] 没有检测到新的代码修改，无需提交。
    goto PUSH
)

git commit -m "Update: %DATETIME%"
if errorlevel 1 goto ERROR

:PUSH
echo.
echo [4/4] 正在上传 GitHub...
git push origin main
if errorlevel 1 goto ERROR

echo.
echo ==========================================
echo [成功] 代码已经上传到 GitHub！
echo ==========================================
echo.
echo 仓库地址：
echo https://github.com/mrgaoshuiquan/cfnew-multiuser-panel
echo.
pause
exit /b 0

:ERROR
echo.
echo ==========================================
echo [失败] 操作过程中出现错误！
echo 请检查上方错误信息。
echo ==========================================
echo.
pause
exit /b 1
