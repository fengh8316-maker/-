/**
 * 墨影闯关 - 微信小游戏构建脚本
 * 将 HTML5 版源码打包为微信小游戏单文件
 * 运行: node build-wechat.js
 */

const fs = require('fs');
const path = require('path');

const wechatDir = path.join(__dirname, 'wechat');
const jsDir = path.join(__dirname, 'js');

if (!fs.existsSync(wechatDir)) fs.mkdirSync(wechatDir, { recursive: true });

// Source files in order
const sourceFiles = [
  'particle.js',
  'background.js',
  'bullet.js',
  'enemy.js',
  'player.js',
  'game.js',
];

// WeChat-specific override file
const wechatMain = path.join(wechatDir, '_main.js');

let output = `/**
 * 墨影闯关 - 微信小游戏版
 * 中国风射击生存闯关游戏
 * 自动构建于 ${new Date().toISOString().slice(0, 10)}
 */

(function(){
  const canvas = wx.createCanvas();
  const ctx = canvas.getContext('2d');

  // roundRect polyfill
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
      if (r > w / 2) r = w / 2;
      if (r > h / 2) r = h / 2;
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      return this;
    };
  }

  // Set canvas size
  const info = wx.getSystemInfoSync();
  canvas.width = Math.max(info.windowWidth, info.windowHeight);
  canvas.height = Math.min(info.windowWidth, info.windowHeight);

`;

// Concatenate source files
for (const file of sourceFiles) {
  const content = fs.readFileSync(path.join(jsDir, file), 'utf-8');
  // Remove class exports/imports and wrap in IIFE
  output += `  // ===== ${file} =====\n`;
  // Add classes directly (they're already in global scope in the HTML5 version)
  output += content.split('\n').map(line => '  ' + line).join('\n');
  output += '\n\n';
}

// WeChat-specific HUD adjustment (use touch instructions)
output += `  // ===== WeChat Overrides =====\n`;
output += `  // Override menu text for touch controls\n`;
output += `  Game.prototype.renderMenu = function(ctx) {\n`;
output += `    const w = this.canvas.width, h = this.canvas.height;\n`;
output += `    ctx.fillStyle = 'rgba(245, 240, 232, 0.92)'; ctx.fillRect(0, 0, w, h);\n`;
output += `    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';\n`;
output += `    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.font = 'bold 56px "STKaiti", "KaiTi", "SimKai", serif';\n`;
output += `    ctx.fillText('墨影闯关', w / 2 + 2, h * 0.22 + 2);\n`;
output += `    ctx.fillStyle = '#1a1a1a'; ctx.fillText('墨影闯关', w / 2, h * 0.22);\n`;
output += `    ctx.strokeStyle = '#8B0000'; ctx.lineWidth = 1;\n`;
output += `    ctx.beginPath(); ctx.moveTo(w / 2 - 60, h * 0.3); ctx.lineTo(w / 2 + 60, h * 0.3); ctx.stroke();\n`;
output += `    ctx.fillStyle = '#4a4a4a'; ctx.font = '20px "STKaiti", "KaiTi", "SimKai", serif';\n`;
output += `    ctx.fillText('— 中国风射击生存 —', w / 2, h * 0.36);\n`;
output += `    const btnX = w / 2, btnY = h * 0.52, btnW = 180, btnH = 50;\n`;
output += `    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.roundRect(btnX - btnW / 2, btnY - btnH / 2, btnW, btnH, 4); ctx.fill();\n`;
output += `    ctx.fillStyle = '#f5f0e8'; ctx.font = '22px "STKaiti", "KaiTi", "SimKai", serif';\n`;
output += `    ctx.fillText('开始闯关', btnX, btnY);\n`;
output += `    ctx.fillStyle = '#6a6a6a'; ctx.font = '14px "STKaiti", "KaiTi", "SimKai", serif';\n`;
output += `    ctx.fillText('手指拖动移动 · 自动瞄准射击', w / 2, h * 0.68);\n`;
output += `    ctx.fillText('消灭所有敌人过关 · 选择提升继续闯关', w / 2, h * 0.73);\n`;
output += `    ctx.fillStyle = 'rgba(139, 0, 0, 0.12)'; ctx.font = '28px "STKaiti", "KaiTi", serif';\n`;
output += `    ctx.fillText('墨', w / 2, h * 0.88);\n`;
output += `    ctx.restore();\n`;
output += `  };\n\n`;

// WeChat input handling
output += `  // ===== WeChat Input =====\n`;
output += `  const game = new Game(canvas);\n`;
output += `  const keys = {};\n`;
output += `  const touch = { x: canvas.width / 2, y: canvas.height / 2, active: false };\n\n`;

output += `  wx.onTouchStart((e) => {\n`;
output += `    const t = e.touches[0];\n`;
output += `    touch.x = t.clientX; touch.y = t.clientY; touch.active = true;\n`;
output += `    if (game.state === GAME_STATE.MENU) { game.start(); }\n`;
output += `    else if (game.state === GAME_STATE.GAME_OVER) {\n`;
output += `      const btnX = canvas.width/2, btnY = canvas.height*0.70, btnW=180, btnH=48;\n`;
output += `      if (touch.x>=btnX-btnW/2 && touch.x<=btnX+btnW/2 && touch.y>=btnY-btnH/2 && touch.y<=btnY+btnH/2) game.start();\n`;
output += `    } else if (game.state === GAME_STATE.LEVEL_COMPLETE && game.victoryTimer <= 0) {\n`;
output += `      const cardW=160, cardH=200, gap=30;\n`;
output += `      const totalW = game.upgradeOptions.length*cardW+(game.upgradeOptions.length-1)*gap;\n`;
output += `      const startX = (canvas.width-totalW)/2, cardY = canvas.height*0.35;\n`;
output += `      for (let i=0; i<game.upgradeOptions.length; i++) {\n`;
output += `        const cx = startX+i*(cardW+gap)+cardW/2;\n`;
output += `        if (touch.x>=cx-cardW/2 && touch.x<=cx+cardW/2 && touch.y>=cardY-cardH/2 && touch.y<=cardY+cardH/2) { game.selectUpgrade(i); break; }\n`;
output += `      }\n`;
output += `    }\n`;
output += `  });\n\n`;

output += `  wx.onTouchMove((e) => { const t = e.touches[0]; touch.x = t.clientX; touch.y = t.clientY; });\n`;
output += `  wx.onTouchEnd(() => { touch.active = false; });\n\n`;

output += `  wx.onKeyDown && wx.onKeyDown((e) => {\n`;
output += `    keys[e.key.toLowerCase()] = true;\n`;
output += `    if (game.state === GAME_STATE.LEVEL_COMPLETE && game.victoryTimer <= 0) {\n`;
output += `      const num = parseInt(e.key); if (num>=1 && num<=3) game.selectUpgrade(num-1);\n`;
output += `    }\n`;
output += `    if ((e.key==='Enter'||e.key===' ') && (game.state===GAME_STATE.MENU||game.state===GAME_STATE.GAME_OVER)) game.start();\n`;
output += `  });\n`;
output += `  wx.onKeyUp && wx.onKeyUp((e) => { keys[e.key.toLowerCase()] = false; });\n\n`;

output += `  game.keys = keys;\n`;
output += `  game.mouse = touch;\n\n`;

// Game loop
output += `  // ===== Game Loop =====\n`;
output += `  let lastTime = 0;\n`;
output += `  function loop(time) {\n`;
output += `    const dt = lastTime ? Math.min((time-lastTime)/1000, 0.05) : 0.016;\n`;
output += `    lastTime = time;\n`;
output += `    if (touch.active) { game.mouse.x = touch.x; game.mouse.y = touch.y; }\n`;
output += `    game.update(dt);\n`;
output += `    game.render();\n`;
output += `    wx.requestAnimationFrame(loop);\n`;
output += `  }\n`;
output += `  wx.requestAnimationFrame(loop);\n`;
output += `})();\n`;

fs.writeFileSync(path.join(wechatDir, 'game.js'), output, 'utf-8');
console.log('WeChat game.js built successfully!');
console.log(`Output: ${path.join(wechatDir, 'game.js')}`);
console.log(`Size: ${(output.length / 1024).toFixed(1)} KB`);
