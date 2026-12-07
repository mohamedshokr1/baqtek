(function () {
  var data = window.BAQTEK_DATA;
  var C = data.carriers;
  var PLANS = data.plans;
  var nf = new Intl.NumberFormat('en-US');
  var out = document.getElementById('out');
  var form = document.getElementById('need');
  var gbEl = document.getElementById('gb');
  var minEl = document.getElementById('min');
  var budgetEl = document.getElementById('budget');

  function n(v) { return nf.format(Math.round(v * 100) / 100); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function gbOf(p) {
    var v = p.units ? (p.units * (p.dataMBPerUnit || 1)) / 1024 : p.dataGB;
    return Math.round(v * 10) / 10;
  }
  function minOf(p) { return p.units ? p.units / (p.unitsPerMinute || 1) : p.minutes; }
  function unitsFor(p, need) {
    return need.gb * 1024 * (p.dataMBPerUnit || 1) + need.min * (p.unitsPerMinute || 1);
  }
  function fits(p, need) {
    if (!need.gb && !need.min) return true;
    if (p.units) return unitsFor(p, need) <= p.units;
    return (p.dataGB || 0) >= need.gb && (p.minutes || 0) >= need.min;
  }
  function cover(p, need) {
    if (!need.gb && !need.min) return 1;
    if (p.units) return Math.min(1, p.units / unitsFor(p, need));
    var parts = [];
    if (need.gb > 0) parts.push(Math.min(1, (p.dataGB || 0) / need.gb));
    if (need.min > 0) parts.push(Math.min(1, (p.minutes || 0) / need.min));
    return parts.length ? Math.min.apply(null, parts) : 1;
  }
  function byPrice(a, b) { return a.price - b.price; }
  function dot(p) { return '<span class="dot" style="background:' + C[p.carrier].color + '"></span>'; }
  function fmtDate(iso) {
    var m = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    return parseInt(p[2], 10) + ' ' + m[parseInt(p[1], 10) - 1] + ' ' + p[0];
  }

  function facts(p) {
    var approx = p.units ? '≈ ' : '';
    var h = '<span><b class="num">' + approx + n(gbOf(p)) + '</b> جيجا</span>';
    h += '<span><b class="num">' + approx + n(Math.round(minOf(p))) + '</b> دقيقة</span>';
    return h;
  }

  function row(p, note) {
    return '<li>' + dot(p) +
      '<span class="who"><b>' + esc(C[p.carrier].name) + ' · ' + esc(p.name) + '</b>' +
      '<small>' + esc(p.family) + ' · ' + n(gbOf(p)) + ' جيجا · ' + n(Math.round(minOf(p))) + ' دقيقة</small></span>' +
      '<span class="price"><b>' + n(p.price) + '</b><small>' + note + '</small></span></li>';
  }

  function render() {
    var need = {
      gb: Math.max(0, parseFloat(gbEl.value) || 0),
      min: Math.max(0, parseInt(minEl.value, 10) || 0),
      budget: Math.max(0, parseInt(budgetEl.value, 10) || 0)
    };
    try { localStorage.setItem('baqtek.need', JSON.stringify(need)); } catch (e) {}

    var covering = PLANS.filter(function (p) { return fits(p, need); }).sort(byPrice);
    var html = '';

    if (!covering.length) {
      var closest = {};
      PLANS.forEach(function (p) {
        if (!closest[p.carrier] || cover(p, need) > cover(closest[p.carrier], need)) closest[p.carrier] = p;
      });
      var list = Object.keys(closest).map(function (k) { return closest[k]; })
        .sort(function (a, b) { return cover(b, need) - cover(a, need); });

      html += '<section class="result stack">';
      html += '<p class="eyebrow">طلبك أكبر من أكبر باقة عند الأربعة</p>';
      html += '<h2 class="emptyhead">مفيش باقة بتغطي <span class="num">' + n(need.gb) + '</span> جيجا و<span class="num">' + n(need.min) + '</span> دقيقة</h2>';
      html += '<p class="count">أقرب حاجة عند كل شركة تحت. النسبة اللي جنبها هي قد إيه من طلبك بتغطيه، واللي ناقص بتكمله من رصيدك أو بباقة إنترنت زيادة.</p>';
      html += '<div class="others"><ul>';
      list.forEach(function (p) {
        var pct = Math.round(cover(p, need) * 100);
        html += '<li>' + dot(p) +
          '<span class="who"><b>' + esc(C[p.carrier].name) + ' · ' + esc(p.name) + '</b>' +
          '<small>' + n(p.price) + ' جنيه · ' + n(gbOf(p)) + ' جيجا · ' + n(Math.round(minOf(p))) + ' دقيقة</small></span>' +
          '<span class="cov"><span class="covbar"><i style="width:' + pct + '%"></i></span><small>' + pct + '%</small></span></li>';
      });
      html += '</ul></div></section>';
      out.innerHTML = html;
      return;
    }

    var perCarrier = {};
    covering.forEach(function (p) { if (!perCarrier[p.carrier]) perCarrier[p.carrier] = p; });
    var best = Object.keys(perCarrier).map(function (k) { return perCarrier[k]; }).sort(byPrice);
    var top = best[0];
    var runner = best[1];
    var missing = Object.keys(C).filter(function (k) { return !perCarrier[k]; });

    var lead = '';
    lead += '<p class="eyebrow">أرخص باقة بتغطي احتياجك</p>';
    lead += '<p class="big"><span class="num">' + n(top.price) + '</span><span class="cur">جنيه</span><span class="per">في الشهر</span></p>';
    lead += '<p class="planline">' + dot(top) + esc(top.name) + ' <span class="sub">· ' + esc(C[top.carrier].name) + '</span></p>';
    lead += '<p class="facts">' + facts(top) + '</p>';
    if (runner) {
      lead += '<p class="save">أرخص من أقرب منافس بـ <b class="num">' + n(Math.round(runner.price - top.price)) + '</b> جنيه</p>';
    }
    lead += '<a class="src" href="' + esc(top.source) + '" target="_blank" rel="noopener">صفحة الباقة على ' + esc(C[top.carrier].name) + ' ↗</a>';

    var side = '';
    if (best.length > 1) {
      side += '<div class="others"><p class="eyebrow">باقي الشركات</p><ul>';
      best.slice(1).forEach(function (p) {
        side += row(p, '+' + n(Math.round(p.price - top.price)) + ' جنيه');
      });
      side += '</ul></div>';
    }

    var tail = '';
    if (need.budget > 0 && top.price > need.budget) {
      tail += '<div class="note warn"><h2>أغلى من ميزانيتك</h2><p>أرخص حاجة بتغطي استهلاكك بـ <strong>' + n(top.price) + ' جنيه</strong>، يعني <strong>' + n(Math.round(top.price - need.budget)) + ' جنيه</strong> فوق اللي حددته.</p></div>';
    }
    if (missing.length) {
      tail += '<p class="count">' + esc(missing.map(function (k) { return C[k].name; }).join(' و')) + ' مفيهاش باقة بتغطي الرقم ده.</p>';
    }
    tail += '<p class="count">الأسعار من صفحات الشركات بتاريخ ' + esc(fmtDate(data.updated)) + '، والباقات الشهرية بتتجدد لوحدها.</p>';

    out.innerHTML = '<section class="result"><div class="lead">' + lead + '</div>' + side + tail + '</section>';
  }

  function debounce(fn, ms) {
    var t;
    return function () { clearTimeout(t); t = setTimeout(fn, ms); };
  }

  var update = debounce(render, 140);
  form.addEventListener('input', update);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    render();
    if (window.matchMedia('(max-width: 719px)').matches) out.scrollIntoView({ block: 'start' });
  });
  document.getElementById('presets').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    gbEl.value = b.dataset.gb;
    minEl.value = b.dataset.min;
    budgetEl.value = b.dataset.budget;
    render();
  });

  try {
    var saved = JSON.parse(localStorage.getItem('baqtek.need') || 'null');
    if (saved) { gbEl.value = saved.gb; minEl.value = saved.min; budgetEl.value = saved.budget; }
  } catch (e) {}

  document.getElementById('updated').textContent = fmtDate(data.updated);

  var themeBtn = document.getElementById('theme');
  function syncTheme() {
    var dark = document.documentElement.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-label', dark ? 'الوضع النهاري' : 'الوضع الليلي');
  }
  themeBtn.addEventListener('click', function () {
    var next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('baqtek.theme', next); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  render();
})();
