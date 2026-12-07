(function () {
  var data = window.BAQTEK_DATA;
  var CARRIERS = data.carriers;
  var PLANS = data.plans;
  var nf = new Intl.NumberFormat('en-US');

  var state = { carrier: 'all', price: 0, gb: 0, type: 'all', sort: 'price' };

  var rows = document.getElementById('rows');
  var count = document.getElementById('count');

  function num(n) {
    var r = Math.round(n * 100) / 100;
    return nf.format(r);
  }

  function dataMax(p) {
    if (p.units) return (p.units * (p.dataMBPerUnit || 1)) / 1024;
    return p.dataGB;
  }

  function minMax(p) {
    if (p.units) return p.units / (p.unitsPerMinute || 1);
    return p.minutes;
  }

  function td(label, text, cls) {
    var cell = document.createElement('td');
    if (cls) cell.className = cls;
    cell.setAttribute('data-label', label);
    cell.textContent = text;
    return cell;
  }

  function render() {
    var list = PLANS.filter(function (p) {
      if (state.carrier !== 'all' && p.carrier !== state.carrier) return false;
      if (state.type !== 'all' && p.type !== state.type) return false;
      if (state.price > 0 && p.price > state.price) return false;
      if (state.gb > 0 && dataMax(p) < state.gb) return false;
      return true;
    });

    if (state.sort === 'price') list.sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'gb') list.sort(function (a, b) { return dataMax(b) - dataMax(a); });
    if (state.sort === 'minutes') list.sort(function (a, b) { return minMax(b) - minMax(a); });

    rows.innerHTML = '';

    list.forEach(function (p) {
      var tr = document.createElement('tr');

      var c = document.createElement('td');
      c.setAttribute('data-label', 'الشركة');
      var dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = CARRIERS[p.carrier].color;
      dot.style.display = 'inline-block';
      dot.style.marginInlineEnd = '6px';
      c.appendChild(dot);
      c.appendChild(document.createTextNode(CARRIERS[p.carrier].name));
      tr.appendChild(c);

      var nameCell = document.createElement('td');
      nameCell.setAttribute('data-label', 'الباقة');
      var name = document.createElement('div');
      name.className = 't-name';
      name.textContent = p.name;
      nameCell.appendChild(name);
      var sub = document.createElement('div');
      sub.className = 't-sub';
      sub.textContent = p.units
        ? p.family + ' · ' + num(p.units) + ' ' + p.unitLabel
        : p.family;
      nameCell.appendChild(sub);
      tr.appendChild(nameCell);

      var priceCell = td('السعر', num(p.price) + ' ج', 't-price');
      if (p.priceNote) priceCell.title = 'السعر ' + p.priceNote;
      tr.appendChild(priceCell);

      tr.appendChild(td('الجيجا', (p.units ? '≈ ' : '') + num(Math.round(dataMax(p) * 10) / 10)));
      tr.appendChild(td('الدقايق', (p.units ? '≈ ' : '') + num(Math.round(minMax(p)))));

      var typeMap = { prepaid: 'مقدماً', control: 'كنترول', postpaid: 'فاتورة' };
      tr.appendChild(td('النوع', typeMap[p.type] || p.type));

      var linkCell = document.createElement('td');
      linkCell.setAttribute('data-label', 'الصفحة');
      var a = document.createElement('a');
      a.href = p.source;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'الموقع الرسمي ↗';
      linkCell.appendChild(a);
      tr.appendChild(linkCell);

      rows.appendChild(tr);
    });

    count.textContent = list.length + ' باقة من ' + PLANS.length + '، والجيجا والدقايق اللي جنبها علامة ≈ معناها أقصى حاجة الباقة بتديها لو صرفتها كلها على النت أو كلها على الدقايق.';
  }

  document.getElementById('carrier-chips').addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    state.carrier = btn.dataset.carrier;
    Array.prototype.forEach.call(this.querySelectorAll('button'), function (b) {
      b.classList.toggle('on', b === btn);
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

  document.getElementById('updated').textContent = data.updated;
  render();
})();
