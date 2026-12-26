// The post pages' inline table-of-contents script calls document.ready().
document.ready = function (f) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', f);
  else f();
};
document.ready(function () {
  var button = document.querySelector('.theme');
  function sync() {
    button.setAttribute('aria-label', document.body.classList.contains('dark-theme') ? '切换到浅色' : '切换到深色');
  }
  sync();
  button.addEventListener('click', function () {
    var dark = document.body.classList.toggle('dark-theme');
    try { localStorage.theme = dark ? 'dark' : 'light'; } catch (e) {}
    sync();
  });
});

document.ready(function () {
  // Copy buttons sit outside the scrolling code block so they stay in the corner.
  document.querySelectorAll('.post-content figure.highlight').forEach(function (figure) {
    var box = document.createElement('div'), button = document.createElement('button');
    box.className = 'code';
    button.type = 'button';
    button.textContent = '复制';
    figure.replaceWith(box);
    box.append(figure, button);
    button.addEventListener('click', function () {
      var lines = figure.querySelectorAll('.code .line');
      var text = Array.from(lines, function (line) { return line.textContent; }).join('\n');
      navigator.clipboard.writeText(text).then(function () { button.textContent = '已复制'; }, function () { button.textContent = '复制失败'; })
        .then(function () { setTimeout(function () { button.textContent = '复制'; }, 1600); });
    });
  });

  var pictures = document.querySelectorAll('.post-content img');
  if (!pictures.length) return;
  var viewer = document.createElement('dialog'), large = new Image(), close = document.createElement('button');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label', '查看大图');
  close.type = 'button';
  close.textContent = '关闭';
  viewer.append(large, close);
  document.body.append(viewer);
  viewer.addEventListener('click', function () { viewer.close(); });
  pictures.forEach(function (picture) {
    function open() { large.src = picture.src; large.alt = ''; viewer.showModal(); }
    picture.tabIndex = 0;
    picture.setAttribute('role', 'button');
    picture.setAttribute('aria-label', '放大图片');
    picture.addEventListener('click', open);
    picture.addEventListener('keydown', function (event) {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(); }
    });
  });
});
