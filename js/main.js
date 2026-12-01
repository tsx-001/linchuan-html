(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- A. 报价估算 ---------- */
  var PER_PAGE = {1:600, 3:450, 5:380, 8:330, 12:300};
  var FEATURE = {form:300, seo:400, cms:1200, lang:800, pay:1500, motion:900};

  var state = {pages:5, rush:0, features:{}};
  var priceText = document.getElementById('priceText');
  var priceWrap = document.getElementById('priceWrap');
  var daysEl = document.getElementById('daysText');

  function money(n){ return '¥' + Math.round(n).toLocaleString('en-US'); }
  function round100(n){ return Math.round(n/100)*100; }

  var shown = {low:1710, high:2250};
  var rafId = null;

  function draw(low, high){ priceText.textContent = money(low) + ' – ' + money(high); }

  function tweenTo(low, high){
    var from = {low:shown.low, high:shown.high};
    if (reduce || rafId === null && Math.abs(low - from.low) < 40){
      shown.low = low; shown.high = high; draw(low, high); return;
    }
    var t0 = performance.now(), dur = 480;
    if (rafId) cancelAnimationFrame(rafId);
    function step(now){
      var p = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      var l = from.low + (low - from.low) * e;
      var h = from.high + (high - from.high) * e;
      shown.low = l; shown.high = h;
      draw(l, h);
      if (p < 1){ rafId = requestAnimationFrame(step); } else { rafId = null; }
    }
    rafId = requestAnimationFrame(step);

    if (!reduce){
      priceWrap.classList.remove('bump');
      void priceWrap.offsetWidth;
      priceWrap.classList.add('bump');
    }
  }

  function compute(){
    var base = state.pages * PER_PAGE[state.pages];
    var extra = 0, count = 0;
    for (var key in state.features){
      if (state.features[key]) { extra += FEATURE[key] || 0; count++; }
    }
    var total = base + extra;
    if (state.rush) total = total * 1.3;

    var low = round100(total * 0.9);
    var high = round100(total * 1.18);

    var days = state.pages <= 1 ? 3 : state.pages <= 3 ? 5 : state.pages <= 5 ? 7 : state.pages <= 8 ? 10 : 14;
    days += count * 2;
    if (state.rush) days = Math.max(2, Math.round(days * 0.7));

    tweenTo(low, high);
    daysEl.textContent = '约 ' + days + ' 个工作日';
  }

  /* 分段控件的滑块指示器 */
  function initSeg(root){
    var ind = document.createElement('span');
    ind.className = 'seg-ind';
    ind.setAttribute('aria-hidden', 'true');
    root.appendChild(ind);

    function place(btn){
      if (!btn) return;
      ind.style.width = btn.offsetWidth + 'px';
      ind.style.transform = 'translateX(' + (btn.offsetLeft) + 'px)';
    }
    function current(){
      return root.querySelector('button[aria-pressed="true"]');
    }
    root.addEventListener('click', function(e){
      var btn = e.target.closest('button');
      if (!btn || !root.contains(btn)) return;
      Array.prototype.forEach.call(root.querySelectorAll('button'), function(b){
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      place(btn);
      if (btn.hasAttribute('data-pages')) state.pages = parseInt(btn.getAttribute('data-pages'), 10);
      if (btn.hasAttribute('data-rush')) state.rush = parseInt(btn.getAttribute('data-rush'), 10);
      compute();
    });
    place(current());
    window.addEventListener('resize', function(){ place(current()); });
  }

  var segPages = document.getElementById('segPages');
  var segRush = document.getElementById('segRush');
  initSeg(segPages);
  initSeg(segRush);

  /* 字体加载完后重算一次滑块宽度 */
  setTimeout(function(){
    [segPages, segRush].forEach(function(root){
      var b = root.querySelector('button[aria-pressed="true"]');
      var ind = root.querySelector('.seg-ind');
      if (b && ind){
        ind.style.width = b.offsetWidth + 'px';
        ind.style.transform = 'translateX(' + b.offsetLeft + 'px)';
      }
    });
  }, 600);

  document.getElementById('checks').addEventListener('change', function(e){
    var input = e.target;
    if (input && input.type === 'checkbox'){
      state.features[input.value] = input.checked;
      compute();
    }
  });

  /* 首次进入视口再算一次，避免动画在屏幕外跑完 */
  if (!reduce){
    var once = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting){ compute(); once.disconnect(); }
      });
    }, {threshold:.3});
    once.observe(document.querySelector('.calc'));
  } else {
    compute();
  }

  /* ---------- B. 滚动进场 ---------- */
  if (!reduce){
    var groups = {};
    Array.prototype.forEach.call(document.querySelectorAll('.rv'), function(el){
      var key = el.parentNode;
      if (!groups[key]) groups[key] = [];
      groups[key].push(el);
    });
    Object.keys(groups).forEach(function(k){
      groups[k].forEach(function(el, i){
        el.style.transitionDelay = Math.min(i, 5) * 90 + 'ms';
      });
    });

    var rvObs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting){
          en.target.classList.add('in');
          rvObs.unobserve(en.target);
        }
      });
    }, {threshold:.12, rootMargin:'0px 0px -8% 0px'});
    Array.prototype.forEach.call(document.querySelectorAll('.rv'), function(el){ rvObs.observe(el); });

    var headObs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting){ en.target.classList.add('in'); headObs.unobserve(en.target); }
      });
    }, {threshold:.2});
    Array.prototype.forEach.call(document.querySelectorAll('.sec-head'), function(el){ headObs.observe(el); });

    var stepObs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (en.isIntersecting){
          en.target.classList.add('in');
          stepObs.unobserve(en.target);
        }
      });
    }, {threshold:.4});
    Array.prototype.forEach.call(document.querySelectorAll('.step'), function(el, i){
      var line = el.querySelector('.no');
      if (line) line.style.setProperty('--d', (i * 120) + 'ms');
      stepObs.observe(el);
    });
  } else {
    Array.prototype.forEach.call(document.querySelectorAll('.rv'), function(el){ el.classList.add('in'); });
    Array.prototype.forEach.call(document.querySelectorAll('.sec-head'), function(el){ el.classList.add('in'); });
    Array.prototype.forEach.call(document.querySelectorAll('.step'), function(el){ el.classList.add('in'); });
  }

  /* ---------- C. 顶栏：滚动阴影 + 进度 + 导航高亮 ---------- */
  var header = document.getElementById('header');
  var prog = document.getElementById('progress');
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('#nav a'));
  var sections = ['services','works','process','faq','contact']
    .map(function(id){ return document.getElementById(id); })
    .filter(Boolean);

  var scrollQueued = false;
  function onScroll(){
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(function(){
      var y = window.scrollY || window.pageYOffset;
      var h = document.body.scrollHeight - window.innerHeight;
      header.classList.toggle('scrolled', y > 8);
      prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
      scrollQueued = false;
    });
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();

  if ('IntersectionObserver' in window){
    var navObs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (!en.isIntersecting) return;
        var id = en.target.id;
        navLinks.forEach(function(a){
          a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
      });
    }, {rootMargin:'-45% 0px -50% 0px', threshold:0});
    sections.forEach(function(s){ navObs.observe(s); });
  }

  /* ---------- D. 复制邮箱 ---------- */
  var btn = document.getElementById('copyBtn');
  var mail = document.getElementById('mailLink');
  var timer = null;
  function restore(){ btn.textContent = '复制邮箱'; btn.setAttribute('data-state','idle'); }
  function done(){
    btn.textContent = '已复制';
    btn.setAttribute('data-state','done');
    clearTimeout(timer);
    timer = setTimeout(restore, 1800);
  }
  function fallback(text){
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch(err){ btn.textContent = text; }
    document.body.removeChild(ta);
  }
  btn.addEventListener('click', function(){
    var text = mail.textContent.trim();
    if (navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(done, function(){ fallback(text); });
    } else { fallback(text); }
  });

  /* ---------- E. 问答符号 ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.faq details'), function(d){
    var sign = d.querySelector('.sign');
    function sync(){ sign.textContent = d.open ? '−' : '+'; }
    d.addEventListener('toggle', sync);
    sync();
  });
})();
