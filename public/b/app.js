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

  function table(list, need, caption) {
    var h = '<table class="tbl"><caption>' + caption + '</caption><thead><tr>' +
      '<th></th><th>الباقة</th><th class="n">السعر</th><th class="n">جيجا</th><th class="n">دقايق</th><th>النوع</th><th></th>' +
      '</tr></thead><tbody>';
    list.forEach(function (p) {
      var approx = p.units ? '≈ ' : '';
      var color = C[p.carrier].color;
      var sub = need ? (Math.round(cover(p, need) * 100) + '% من طلبك') : (C[p.carrier].name + ' · ' + p.family);
      h += '<tr>' +
        '<td class="st" style="--c:' + color + '"></td>' +
        '<td class="nm"><b>' + esc(p.name) + '</b>' +
          '<small class="d">' + esc(C[p.carrier].name) + ' · ' + esc(p.family) + ' · ' + esc(TYPES[p.type] || p.type) + '</small>' +
          '<small class="m">' + approx + n(gbOf(p)) + ' جيجا · ' + approx + n(Math.round(minOf(p))) + ' دقيقة · ' + esc(sub) + '</small>' +
        '</td>' +
        '<td class="n pv">' + n(p.price) + '</td>' +
        '<td class="n gb">' + approx + n(gbOf(p)) + '</td>' +
        '<td class="n mn">' + approx + n(Math.round(minOf(p))) + '</td>' +
        '<td class="ty">' + esc(TYPES[p.type] || p.type) + '</td>' +
        '<td class="lk"><a href="' + esc(p.source) + '" target="_blank" rel="noopener" aria-label="صفحة ' + esc(p.name) + '">↗</a></td>' +
        '</tr>';
    });
    return h + '</tbody></table>';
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

      html += '<div class="emptybox"><h2>مفيش باقة بتغطي ' + n(need.gb) + ' جيجا و' + n(need.min) + ' دقيقة</h2>' +
        '<p>طلبك أكبر من أكبر باقة عند الأربعة. تحت أقرب حاجة عند كل شركة، والنسبة هي قد إيه من طلبك بتغطيه.</p></div>';
      html += table(list, need, 'أقرب حاجة عند كل شركة');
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
    var color = C[top.carrier].color;

    html += '<div class="res" style="--c:' + color + '">' +
      '<div class="res-head"><span class="rl">أرخص باقة بتغطي احتياجك</span>' +
        '<span class="chip' + (top.carrier === 'etisalat' ? ' etisalat' : '') + '" style="--c:' + color + '">' + esc(C[top.carrier].name) + '</span></div>' +
      '<div class="res-main">' +
        '<p class="res-plan"><b>' + esc(top.name) + '</b><span>' + esc(top.family) + ' · ' + esc(TYPES[top.type] || top.type) + '</span></p>' +
        '<p class="res-price"><span class="num">' + n(top.price) + '</span><span class="cur">جنيه / شهر</span></p>' +
      '</div>' +
      '<dl class="res-cells">' +
        '<div><dt>جيجا</dt><dd>' + approx + n(gbOf(top)) + '</dd></div>' +
        '<div><dt>دقيقة</dt><dd>' + approx + n(Math.round(minOf(top))) + '</dd></div>' +
        '<div><dt>' + (runner ? 'فرق عن التالي' : 'الشركة') + '</dt><dd>' +
          (runner ? n(Math.round(runner.price - top.price)) + ' جنيه' : esc(C[top.carrier].name)) + '</dd></div>' +
      '</dl>' +
      (runner ? '<p class="res-note">أرخص من أقرب منافس بـ <b>' + n(Math.round(runner.price - top.price)) + ' جنيه</b></p>' : '') +
      '</div>';
    html += '<p class="src"><a href="' + esc(top.source) + '" target="_blank" rel="noopener">صفحة الباقة على ' + esc(C[top.carrier].name) + ' ↗</a></p>';

    if (best.length > 1) html += table(best.slice(1), null, 'باقي الشركات');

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
    if (window.matchMedia('(max-width: 820px)').matches) out.scrollIntoView({ block: 'start' });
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

  Array.prototype.forEach.call(document.querySelectorAll('.js-updated'), function (el) { el.textContent = fmtDate(data.updated); });
  render();
})();
