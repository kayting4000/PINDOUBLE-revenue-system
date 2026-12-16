@echo off
cd /d d:\ITD\frontend
rmdir /s /q node_modules 2>nul
rmdir /s /q dist 2>nul
del package-lock.json 2>nul
npm install
echo INSTALL_DONE
node node_modules/vite/bin/vite.js build --config vite.config.js
echo BUILD_DONE