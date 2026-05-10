const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = 3000;
const FILE = 'mouse-medical-diary.html';

function getLocalIP() {
    const nets = os.networkInterfaces();
    for (const name of Object.keys(nets)) {
        for (const net of nets[name]) {
            if (net.family === 'IPv4' && !net.internal) return net.address;
        }
    }
    return '127.0.0.1';
}

const server = http.createServer((req, res) => {
    const filePath = path.join(__dirname, FILE);
    fs.readFile(filePath, 'utf-8', (err, content) => {
        if (err) {
            res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Server Error');
            return;
        }
        res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Access-Control-Allow-Origin': '*'
        });
        res.end(content);
    });
});

server.listen(PORT, '0.0.0.0', () => {
    const ip = getLocalIP();
    console.log('');
    console.log('🐭 老鼠学医日记 已启动！');
    console.log('───────────────────────────');
    console.log(`  本机访问: http://localhost:${PORT}`);
    console.log(`  局域网访问: http://${ip}:${PORT}`);
    console.log('  同 WiFi 下的手机/电脑打开上面地址即可看到');
    console.log('  按 Ctrl+C 停止');
    console.log('───────────────────────────');
});
