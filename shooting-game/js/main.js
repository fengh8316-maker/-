// roundRect polyfill for older browsers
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

(function() {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // Set canvas resolution
  canvas.width = 800;
  canvas.height = 600;

  const game = new Game(canvas);

  // Input state
  const keys = {};
  let mouse = { x: canvas.width / 2, y: canvas.height / 2 };
  let mouseClicked = false;

  // Keyboard
  document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;

    // Number keys for upgrade selection
    if (game.state === GAME_STATE.LEVEL_COMPLETE) {
      const num = parseInt(e.key);
      if (num >= 1 && num <= 3) {
        game.selectUpgrade(num - 1);
      }
    }

    // Enter/Space to start/restart
    if (e.key === 'Enter' || e.key === ' ') {
      if (game.state === GAME_STATE.MENU) {
        game.start();
      } else if (game.state === GAME_STATE.GAME_OVER) {
        game.start();
      }
    }

    e.preventDefault();
  });

  document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    e.preventDefault();
  });

  // Mouse
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = (e.clientX - rect.left) * scaleX;
    mouse.y = (e.clientY - rect.top) * scaleY;
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    if (game.state === GAME_STATE.MENU) {
      game.start();
    } else if (game.state === GAME_STATE.GAME_OVER) {
      // Check if clicked on restart button
      const btnX = canvas.width / 2;
      const btnY = canvas.height * 0.70;
      const btnW = 180;
      const btnH = 48;
      if (mx >= btnX - btnW / 2 && mx <= btnX + btnW / 2 &&
          my >= btnY - btnH / 2 && my <= btnY + btnH / 2) {
        game.start();
      }
    } else if (game.state === GAME_STATE.LEVEL_COMPLETE) {
      // Check upgrade card clicks
      const cardW = 160;
      const cardH = 200;
      const gap = 30;
      const totalW = game.upgradeOptions.length * cardW + (game.upgradeOptions.length - 1) * gap;
      const startX = (canvas.width - totalW) / 2;
      const cardY = canvas.height * 0.35;

      for (let i = 0; i < game.upgradeOptions.length; i++) {
        const cx = startX + i * (cardW + gap) + cardW / 2;
        if (mx >= cx - cardW / 2 && mx <= cx + cardW / 2 &&
            my >= cardY - cardH / 2 && my <= cardY + cardH / 2) {
          game.selectUpgrade(i);
          break;
        }
      }
    }
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Assign input to game
  game.keys = keys;
  game.mouse = mouse;

  // Game loop
  let lastTime = 0;

  function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // cap at 50ms
    lastTime = timestamp;

    // Update
    game.update(dt);

    // Render
    game.render();

    requestAnimationFrame(loop);
  }

  // Start the loop
  requestAnimationFrame((timestamp) => {
    lastTime = timestamp;
    requestAnimationFrame(loop);
  });
})();
