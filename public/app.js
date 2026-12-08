(function () {
  var data = window.BAQTEK_DATA;
  var C = data.carriers;
  var PLANS = data.plans;
  var TYPES = { prepaid: 'مدفوعة مقدماً', control: 'كنترول', postpaid: 'فاتورة' };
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
  function fmtDate(iso) {
    var m = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var q = String(iso).split('-');
    if (q.length !== 3) return iso;
    return parseInt(q[2], 10) + ' ' + m[parseInt(q[1], 10) - 1] + ' ' + q[0];
  }

  function others(list, need) {
    var h = '<p class="sect">باقي الشركات</p><ol class="index">';
    list.forEach(function (p) {
      var sub = C[p.carrier].name + ' · ' + n(gbOf(p)) + ' جيجا · ' + n(Math.round(minOf(p))) + ' دقيقة';
      var price = n(p.price);
      var extra = '';
      if (need) extra = '<small>' + Math.round(cover(p, need) * 100) + '% من طلبك</small>';
      h += '<li><span class="olabel"><b>' + esc(p.name) + '</b><small>' + esc(sub) + '</small></span>' +
        '<span class="oprice">' + price + extra + '</span></li>';
    });
    return h + '</ol>';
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

      html += '<p class="kicker">مفيش باقة بتغطي الرقم ده</p>';
      html += '<h2 class="emptyhead">طلبك أكبر من أكبر باقة عند الأربعة</h2>';
      html += '<p class="lede-p">أقرب حاجة عند كل شركة تحت، والنسبة جنبها هي قد إيه من طلبك بتغطيه. اللي ناقص بتكمله من رصيدك أو بباقة إنترنت زيادة.</p>';
      html += others(list, need);
      html += '<p class="count">الأسعار من صفحات الشركات بتاريخ ' + esc(fmtDate(data.updated)) + '.</p>';
      out.innerHTML = html;
      return;
    }

    var perCarrier = {};
    covering.forEach(function (p) { if (!perCarrier[p.carrier]) perCarrier[p.carrier] = p; });
    var best = Object.keys(perCarrier).map(function (k) { return perCarrier[k]; }).sort(byPrice);
    var top = best[0];
    var runner = best[1];
    var missing = Object.keys(C).filter(function (k) { return !perCarrier[k]; });
    var approx = top.units ? '≈ ' : '';

    html += '<p class="kicker">أرخص باقة بتغطي احتياجك</p>';
    html += '<div class="planrow"><h2 class="plan">' + esc(top.name) + '</h2>' +
      '<p class="carrier">' + esc(C[top.carrier].name) + ' · ' + esc(top.family) + '</p></div>';
    html += '<div class="fig"><span class="num">' + n(top.price) + '</span></div>';
    html += '<p class="figcap">جنيه في الشهر' +
      (top.priceNote ? ' · ' + esc(top.priceNote) : '') +
      (runner ? ' — أرخص من أقرب منافس بـ ' + n(Math.round(runner.price - top.price)) + ' جنيه' : '') + '</p>';
    // Some carriers quote before tax and others with it, so the gap above is not
    // a like-for-like saving. Say so instead of leaving the number to speak.
    var preTax = function (p) { return !!p && /قبل/.test(String(p.priceNote || '')); };
    if (preTax(top) || preTax(runner)) {
      var preTaxNames = [top, runner].filter(preTax).map(function (p) { return p.name; });
      html += '<p class="count">سعر ' + esc(preTaxNames.join(' و ')) + ' قبل الضرايب، والباقي شامل، فالفرق اللي فوق تقريبي.</p>';
    }
    html += '<dl class="facts">' +
      '<div><dt>جيجا</dt><dd>' + approx + n(gbOf(top)) + '</dd></div>' +
      '<div><dt>دقيقة</dt><dd>' + approx + n(Math.round(minOf(top))) + '</dd></div>' +
      '<div><dt>النوع</dt><dd class="txt">' + esc(TYPES[top.type] || top.type) + '</dd></div>' +
      '</dl>';
    html += '<p class="src"><a href="' + esc(top.source) + '" target="_blank" rel="noopener">صفحة الباقة على ' + esc(C[top.carrier].name) + ' ↗</a></p>';

    if (best.length > 1) html += others(best.slice(1), null);

    if (need.budget > 0 && top.price > need.budget) {
      html += '<div class="note"><h2>أغلى من ميزانيتك</h2><p>أرخص حاجة بتغطي استهلاكك بـ <b>' + n(top.price) + ' جنيه</b>، يعني <b>' +
        n(Math.round(top.price - need.budget)) + ' جنيه</b> فوق اللي حددته.</p></div>';
    }
    if (missing.length) {
      html += '<p class="count">' + esc(missing.map(function (k) { return C[k].name; }).join(' و')) + ' مفيهاش باقة بتغطي الرقم ده.</p>';
    }
    html += '<p class="count">الأسعار من صفحات الشركات بتاريخ ' + esc(fmtDate(data.updated)) + '، والباقات الشهرية بتتجدد لوحدها.</p>';

    out.innerHTML = html;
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
    if (window.matchMedia('(max-width: 860px)').matches) out.scrollIntoView({ block: 'start' });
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
  render();
})();
