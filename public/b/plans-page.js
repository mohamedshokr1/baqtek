(function () {
  var data = window.BAQTEK_DATA;
  var C = data.carriers;
  var PLANS = data.plans;
  var TYPES = { prepaid: 'مدفوعة مقدماً', control: 'كنترول', postpaid: 'فاتورة' };
  var nf = new Intl.NumberFormat('en-US');
  var rows = document.getElementById('rows');
  var count = document.getElementById('count');
  var state = { carrier: 'all', price: 0, gb: 0, type: 'all', sort: 'price' };

  function n(v) { return nf.format(Math.round(v * 100) / 100); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function gbOf(p) {
    var v = p.units ? (p.units * (p.dataMBPerUnit || 1)) / 1024 : p.dataGB;
    return Math.round(v * 10) / 10;
  }
  function minOf(p) { return p.units ? p.units / (p.unitsPerMinute || 1) : p.minutes; }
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

    var h = '<table class="tbl"><thead><tr>' +
      '<th></th><th>الباقة</th><th class="n">السعر</th><th class="n">جيجا</th><th class="n">دقايق</th><th>النوع</th><th></th>' +
      '</tr></thead><tbody>';

    list.forEach(function (p) {
      var approx = p.units ? '≈ ' : '';
      h += '<tr>' +
        '<td class="st" style="--c:' + C[p.carrier].color + '"></td>' +
        '<td class="nm"><b>' + esc(p.name) + '</b>' +
          '<small class="d">' + esc(C[p.carrier].name) + ' · ' + esc(p.family) + '</small>' +
          '<small class="m">' + approx + n(gbOf(p)) + ' جيجا · ' + approx + n(Math.round(minOf(p))) + ' دقيقة</small>' +
        '</td>' +
        '<td class="n pv">' + n(p.price) + '</td>' +
        '<td class="n gb">' + approx + n(gbOf(p)) + '</td>' +
        '<td class="n mn">' + approx + n(Math.round(minOf(p))) + '</td>' +
        '<td class="ty">' + esc(TYPES[p.type] || p.type) + '</td>' +
        '<td class="lk"><a href="' + esc(p.source) + '" target="_blank" rel="noopener" aria-label="صفحة ' + esc(p.name) + ' على ' + esc(C[p.carrier].name) + '">↗</a></td>' +
        '</tr>';
    });

    if (!list.length) {
      h += '<tr><td class="nm" colspan="7" style="padding:18px 0;color:#6E6E73">مفيش باقة بالمواصفات دي. وسّع السعر أو قلّل الجيجا.</td></tr>';
    }

    rows.innerHTML = h + '</tbody></table>';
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

  Array.prototype.forEach.call(document.querySelectorAll('.js-updated'), function (el) { el.textContent = fmtDate(data.updated); });
  document.getElementById('approx-note').textContent =
    'الجيجا والدقايق اللي جنبها ≈ معناها أقصى حاجة الباقة بتديها لو صرفتها كلها على النت أو كلها على الدقايق.';
  render();
})();
