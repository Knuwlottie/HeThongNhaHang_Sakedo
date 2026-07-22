@echo off
setlocal

echo ===========================================
echo  Starting User + Driver backends (Spring Boot)
echo  - User backend : mini-store-backend (port 8080)
echo  - Driver backend: fooddelivery/driver (port 8081 - vui long dam bao da cau hinh)
echo ===========================================
echo.

REM Chay User Backend (mini-store-backend)
echo Starting user backend (mini-store-backend)...
start "user-backend" cmd /k "cd /d ""%~dp0user\mini-store-backend"" && mvnw.cmd spring-boot:run"

REM Chay Driver Backend (fooddelivery - driver)
echo Starting driver backend (fooddelivery driver)...
start "driver-backend" cmd /k "cd /d ""%~dp0driver\driver"" && mvnw.cmd spring-boot:run"

echo.
echo Hai backend da duoc start trong 2 cua so CMD rieng.
echo Dong cua so nay neu khong can giu script nua.

endlocal

