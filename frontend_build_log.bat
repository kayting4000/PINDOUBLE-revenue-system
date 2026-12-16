@echo off
cd /d d:\ITD\frontend
node node_modules/vite/dist/node/cli.js build --config vite.config.js > build.log 2>&1
echo BUILD_EXIT_CODE=%ERRORLEVEL%
type build.log