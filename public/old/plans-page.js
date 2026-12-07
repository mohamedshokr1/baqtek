(function () {
  var data = window.BAQTEK_DATA;
  var C = data.carriers;
  var PLANS = data.plans;
  var nf = new Intl.NumberFormat('en-US');
  var rows = document.getElementById('rows');
  var count = document.getElementById('count');
  var state = { carrier: 'all', price: 0, gb: 0, type: 'all', sort: 'price' };
  var TYPES = { prepaid: 'مدفوعة مقدماً', control: 'كنترول', postpaid: 'فاتورة' };

  function n(v) { return nf.format(Math.round(v * 100) / 100); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function gbOf(p) {
    var v = p.units ? (p.units * (p.dataMBPerUnit || 1)) / 1024 : p.dataGB;
    return Math.round(v * 10) / 10;
  }
  function minOf(p) { return p.units ? p.units / (p.unitsPerMinute || 1) : p.minutes; }
  function dot(p) { return '<span class="dot" style="background:' + C[p.carrier].color + '"></span>'; }
  function fmtDate(iso) {
    var m = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    var q = String(iso).split('-');
    if (q.length !== 3) return iso;
    return parseInt(q[2], 10) + ' ' + m[parseInt(q[1], 10) - 1] + ' ' + q[0];
  }

  function render() {
    var list = PLANS.filter(function (p) {
      if (state.carrier !== 'all' && p.carrier !== state.carrier) return false;
      if (state.type !== 'all' && p.type !== state.type) return false;
      if (state.price > 0 && p.price > state.price) return false;
      if (state.gb > 0 && gbOf(p) < state.gb) return false;
      return true;
    });

    if (state.sort === 'price') list.sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'gb') list.sort(function (a, b) { return gbOf(b) - gbOf(a); });
    if (state.sort === 'minutes') list.sort(function (a, b) { return minOf(b) - minOf(a); });

    var html = '';
    list.forEach(function (p) {
      var approx = p.units ? '≈ ' : '';
      var meta = C[p.carrier].name + ' · ' + n(gbOf(p)) + ' جيجا · ' + n(Math.round(minOf(p))) + ' دقيقة · ' + (TYPES[p.type] || p.type);
      html += '<div class="row" role="row">' +
        '<div class="c-name" role="cell">' + dot(p) +
          '<span class="txt"><b>' + esc(p.name) + '</b><small>' + esc(p.family) + '</small></span></div>' +
        '<div class="c-price" role="cell">' + n(p.price) + ' <span class="u">جنيه</span>' +
          (p.priceNote ? '<small>' + esc(p.priceNote) + '</small>' : '') + '</div>' +
        '<div class="c-gb" role="cell">' + approx + n(gbOf(p)) + '</div>' +
        '<div class="c-min" role="cell">' + approx + n(Math.round(minOf(p))) + '</div>' +
        '<div class="c-type" role="cell">' + (TYPES[p.type] || p.type) + '</div>' +
        '<div class="c-meta" role="cell">' + esc(meta) + '</div>' +
        '<div class="c-link" role="cell"><a href="' + esc(p.source) + '" target="_blank" rel="noopener"><span class="lbl">الصفحة</span><span class="arr">↗</span></a></div>' +
        '</div>';
    });

    if (!list.length) {
      html = '<div class="empty">مفيش باقة بالمواصفات دي. وسّع السعر أو قلّل الجيجا.</div>';
    }

    rows.innerHTML = html;
    count.textContent = list.length + ' باقة من ' + PLANS.length;
  }

  document.getElementById('carrier-seg').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    state.carrier = b.dataset.carrier;
    Array.prototype.forEach.call(this.querySelectorAll('button'), function (x) {
      x.setAttribute('aria-pressed', String(x === b));
    });
    render();
  });

  document.getElementById('f-price').addEventListener('input', function () {
    state.price = parseFloat(this.value) || 0;
    render();
  });
  document.getElementById('f-gb').addEventListener('input', function () {
    state.gb = parseFloat(this.value) || 0;
    render();
  });
  document.getElementById('f-type').addEventListener('change', function () {
    state.type = this.value;
    render();
  });
  document.getElementById('f-sort').addEventListener('change', function () {
    state.sort = this.value;
    render();
  });

  document.getElementById('updated').textContent = fmtDate(data.updated);
  document.getElementById('approx-note').textContent =
    'الجيجا والدقايق اللي جنبها ≈ معناها أقصى حاجة الباقة بتديها لو صرفتها كلها على النت أو كلها على الدقايق.';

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
