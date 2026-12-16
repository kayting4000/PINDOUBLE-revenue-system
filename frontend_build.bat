@echo off
cd /d d:\ITD\frontend
node node_modules/vite/dist/node/cli.js build --config vite.config.js
echo BUILD_DONE