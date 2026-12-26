// The collage: a random Game of Life underneath, rings that tick round the apple like clockwork, windows that take turns in the corners.
(function () {
  var desk = document.querySelector('.desk');
  if (!desk) return;
  var stage = desk.querySelector('.stage'), pause = desk.querySelector('.pause');
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, visible = false, last = 0, clock = 0, due = {};
  function every(name, ms) { if (clock < (due[name] || 0)) return false; due[name] = clock + ms; return true; }

  // Game of Life on a torus, sown at random
  var life = desk.querySelector('.life'), pen = life.getContext('2d'), CELL = 11, cols, rows, grid, seen = [];
  function sow(x0, y0, w, h, density) {
    for (var y = y0; y < y0 + h; y++) for (var x = x0; x < x0 + w; x++) if (Math.random() < density) grid[(y + rows) % rows * cols + (x + cols) % cols] = 1;
  }
  function size() {
    var ratio = Math.min(devicePixelRatio || 1, 2);
    life.width = life.clientWidth * ratio; life.height = life.clientHeight * ratio; pen.setTransform(ratio, 0, 0, ratio, 0, 0);
    cols = Math.ceil(life.clientWidth / CELL); rows = Math.ceil(life.clientHeight / CELL);
    grid = new Uint8Array(cols * rows); seen = []; sow(0, 0, cols, rows, .24);
    for (var i = 0; i < 12; i++) generation();
    drawLife();
  }
  function generation() {
    var next = new Uint8Array(grid.length), count = 0;
    for (var y = 0; y < rows; y++) {
      var up = (y + rows - 1) % rows * cols, mid = y * cols, down = (y + 1) % rows * cols;
      for (var x = 0; x < cols; x++) {
        var l = (x + cols - 1) % cols, r = (x + 1) % cols;
        var n = grid[up + l] + grid[up + x] + grid[up + r] + grid[mid + l] + grid[mid + r] + grid[down + l] + grid[down + x] + grid[down + r];
        if (n === 3 || (n === 2 && grid[mid + x])) { next[mid + x] = 1; count++; }
      }
    }
    grid = next;
    // Settled into still lifes and blinkers: drop a new handful somewhere.
    seen.push(count);
    if (seen.length > 60) { seen.shift(); if (Math.max.apply(0, seen) - Math.min.apply(0, seen) < cols * rows * .004) { sow(Math.floor(Math.random() * cols), Math.floor(Math.random() * rows), 22, 22, .35); seen = []; } }
  }
  function drawLife() {
    pen.clearRect(0, 0, life.clientWidth, life.clientHeight); pen.fillStyle = getComputedStyle(life).color;
    for (var i = 0; i < grid.length; i++) if (grid[i]) pen.fillRect(i % cols * CELL + 1, Math.floor(i / cols) * CELL + 1, CELL - 2, CELL - 2);
  }
  life.addEventListener('pointerdown', function (e) { sow(Math.floor(e.offsetX / CELL) - 3, Math.floor(e.offsetY / CELL) - 3, 7, 7, .5); drawLife(); });

  // Rings move one place at a time
  var rings = Array.from(desk.querySelectorAll('.ring'), function (el) { return { el: el, step: 360 / el.dataset.steps * Math.sign(el.dataset.every), every: Math.abs(el.dataset.every), at: 0 }; });
  function tick() { rings.forEach(function (r, i) { if (every('ring' + i, r.every)) { r.at += r.step; r.el.style.rotate = r.at + 'deg'; } }); }

  // The apple in the middle: five strips, five ways of drawing it, never settled
  var strips = Array.from(desk.querySelectorAll('.apple i')), kinds = strips.map(function (s) { return s.style.backgroundImage; });
  function glitch() {
    var i = Math.floor(Math.random() * strips.length), now = strips.map(function (s) { return s.style.backgroundImage; });
    var free = kinds.filter(function (k) { return k !== now[i] && k !== now[i - 1] && k !== now[i + 1]; });
    strips[i].style.backgroundImage = free[Math.floor(Math.random() * free.length)];
    strips[i].style.translate = '0 ' + (Math.random() * 9 - 4.5).toFixed(1) + '%';
  }

  // Green phosphor wireframe apple
  var tube = desk.querySelector('.crt canvas'), ray = tube.getContext('2d'), profile = [], turn = 0;
  // Half outline of an apple, from the stem dent round to the base: [radius, height]
  profile = [[2, 44], [14, 52], [30, 66], [50, 72], [70, 66], [85, 48], [91, 24], [89, -2], [80, -28], [66, -50], [48, -66], [32, -72], [18, -68], [3, -60]];
  function drawTube() {
    var tilt = .32;
    function point(p, u) { var x = p[0] * Math.cos(u), z = p[0] * Math.sin(u); return [150 + x, 142 - p[1] * Math.cos(tilt) + z * Math.sin(tilt)]; }
    ray.clearRect(0, 0, 300, 260); ray.strokeStyle = '#4dff9a'; ray.lineWidth = 1.5; ray.shadowColor = '#4dff9a'; ray.shadowBlur = 6; ray.beginPath();
    var root = point(profile[0], 0); ray.moveTo(150, root[1]); ray.quadraticCurveTo(151, root[1] - 38, 150 + 16 * Math.cos(turn), root[1] - 62);
    for (var m = 0; m < 14; m++) profile.forEach(function (p, i) { var q = point(p, turn + m / 14 * 2 * Math.PI); i ? ray.lineTo(q[0], q[1]) : ray.moveTo(q[0], q[1]); });
    profile.forEach(function (p) { for (var s = 0; s <= 28; s++) { var q = point(p, turn + s / 28 * 2 * Math.PI); s ? ray.lineTo(q[0], q[1]) : ray.moveTo(q[0], q[1]); } });
    ray.stroke(); ray.shadowBlur = 0; ray.fillStyle = 'rgb(0 0 0 / .28)';
    for (var y = 0; y < 260; y += 4) ray.fillRect(0, y, 300, 1.5);
  }

  // A window closes and comes back in the free corner
  var frames = Array.from(desk.querySelectorAll('.frame')), turnOf = 0;
  function hop(win) {
    if (win.classList.contains('gone') || desk.querySelector('.frame.gone')) return;
    win.classList.add('gone');
    setTimeout(function () {
      win.dataset.spot = [0, 1, 2, 3].find(function (n) { return frames.every(function (f) { return +f.dataset.spot !== n; }); });
      win.classList.remove('gone');
    }, 700);
  }

  function frame(now) {
    if (still || !visible) return;
    var ms = Math.min(now - last, 100);
    if (now - last > 30) {
      last = now; clock += ms; turn += ms / 1400;
      if (every('life', 110)) { generation(); drawLife(); }
      if (every('tube', 80)) drawTube();
      tick();
      if (every('glitch', 380)) glitch();
      if (every('hop', 4000) && clock > 3000) hop(frames[turnOf++ % 3]);
    }
    requestAnimationFrame(frame);
  }
  function sync() {
    desk.classList.toggle('paused', still || !visible); desk.classList.toggle('still', still);
    pause.setAttribute('aria-label', still ? '播放动画' : '暂停动画');
    if (!still && visible) requestAnimationFrame(frame);
  }
  pause.addEventListener('click', function () { still = !still; sync(); });
  new IntersectionObserver(function (s) { visible = s[0].isIntersecting; sync(); }).observe(stage);

  frames.forEach(function (win) { win.querySelector('.shut').addEventListener('click', function () { hop(win); }); });
  document.querySelector('.theme').addEventListener('click', function () { setTimeout(drawLife); });
  var width = 0;
  new ResizeObserver(function () { if (stage.clientWidth !== width) { width = stage.clientWidth; size(); } }).observe(stage);
  drawTube();
})();
