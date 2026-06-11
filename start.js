const { spawn } = require('child_process');
const path = require('path');

const backendDir = path.join(__dirname, 'backend');
const frontendDir = path.join(__dirname, 'frontend');

console.log('=== 棋牌游戏人机对战平台 ===');
console.log('正在启动服务...\n');

let backendStarted = false;
let frontendStarted = false;

const backend = spawn('npm', ['run', 'dev'], {
  cwd: backendDir,
  stdio: 'inherit',
  shell: true
});

backend.on('error', (err) => {
  console.error('后端启动失败:', err.message);
  console.log('请先运行: npm run install:all');
});

backend.on('close', (code) => {
  if (code !== 0) {
    console.log(`后端进程退出，代码: ${code}`);
  }
});

setTimeout(() => {
  const frontend = spawn('npm', ['run', 'dev'], {
    cwd: frontendDir,
    stdio: 'inherit',
    shell: true
  });

  frontend.on('error', (err) => {
    console.error('前端启动失败:', err.message);
    console.log('请先运行: npm run install:all');
  });

  frontend.on('close', (code) => {
    if (code !== 0) {
      console.log(`前端进程退出，代码: ${code}`);
    }
  });
}, 2000);

process.on('SIGINT', () => {
  console.log('\n正在关闭服务...');
  backend.kill('SIGTERM');
  process.exit(0);
});
