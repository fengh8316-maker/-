// 老鼠学医日记 - 一键部署工具
// 使用: node deploy.js

const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync, exec } = require('child_process');

const PORT = 3001; // 用 3001 避免端口冲突
const FILE = path.join(__dirname, 'mouse-medical-diary.html');

// 启动 HTTP 服务器
const server = http.createServer((req, res) => {
    const content = fs.readFileSync(FILE, 'utf-8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(content);
});
server.listen(PORT, '0.0.0.0', () => {
    console.log('✅ HTTP 服务器已启动: http://localhost:' + PORT);
    // 启动隧道
    console.log('🔄 正在创建公网隧道...');
    try {
        exec('npx -y localtunnel --port ' + PORT, { shell: true, cwd: __dirname },
            (err, stdout, stderr) => {
                if (stdout) console.log(stdout);
                if (stderr) {
                    const match = stderr.match(/https?:\/\/[^\s]+/);
                    if (match) console.log('🌐 公网地址: ' + match[0]);
                }
                if (err && !stderr) console.error('❌ 隧道错误:', err.message);
            });
    } catch(e) {
        console.error('❌ 启动失败:', e.message);
    }
});

process.on('SIGINT', () => { server.close(); process.exit(); });
console.log('=== 老鼠学医日记 - 部署工具 ===');
console.log('按 Ctrl+C 停止服务');
