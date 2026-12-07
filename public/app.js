(function () {
  var data = window.BAQTEK_DATA;
  var CARRIERS = data.carriers;
  var PLANS = data.plans;

  var nf = new Intl.NumberFormat('en-US');

  function num(n) {
    var r = Math.round(n * 100) / 100;
    return nf.format(r);
  }

  function gbLabel(v) {
    return (Math.round(v * 10) / 10).toString();
  }

  function capacityUnits(p) {
    return p.units || null;
  }

  function unitsNeeded(p, need) {
    var perMB = p.dataMBPerUnit || 1;
    var perMin = p.unitsPerMinute || 1;
    return need.gb * 1024 * perMB + need.min * perMin;
  }

  function fits(p, need) {
    if (!need.gb && !need.min) return true;
    if (p.units) return unitsNeeded(p, need) <= p.units;
    return p.dataGB >= need.gb && p.minutes >= need.min;
  }

  function ratio(p, need) {
    if (!need.gb && !need.min) return 1;
    if (p.units) return Math.min(1, p.units / unitsNeeded(p, need));
    var parts = [];
    if (need.gb > 0) parts.push(Math.min(1, p.dataGB / need.gb));
    if (need.min > 0) parts.push(Math.min(1, p.minutes / need.min));
    return Math.min.apply(null, parts);
  }

  function quotaChips(p) {
    var out = [];
    if (p.units) {
      var gbEq = (p.units * (p.dataMBPerUnit || 1)) / 1024;
      out.push(num(p.units) + ' ' + p.unitLabel);
      out.push('≈ ' + gbLabel(gbEq) + ' جيجا لوحدها');
      return out;
    }
    out.push(num(p.dataGB) + ' جيجا');
    out.push(num(p.minutes) + ' دقيقة');
    return out;
  }

  function typeLabel(t) {
    return { prepaid: ' prepaid', control: 'control', postpaid: 'postpaid' }[t] || t;
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function carrierLine(p) {
    var wrap = el('div', 'carrier');
    var dot = el('span', 'dot');
    dot.style.background = CARRIERS[p.carrier].color;
    wrap.appendChild(dot);
    wrap.appendChild(el('span', null, CARRIERS[p.carrier].name + ' · ' + p.family));
    return wrap;
  }

  function card(p, opts) {
    opts = opts || {};
    var c = el('article', 'card' + (opts.best ? ' best' : ''));
    if (opts.best) c.appendChild(el('span', 'badge', 'الأرخص'));

    c.appendChild(carrierLine(p));
    c.appendChild(el('h3', null, p.name));

    var price = el('div', 'price', num(p.price));
    price.appendChild(el('small', null, 'جنيه في الشهر'));
    c.appendChild(price);

    var ul = el('ul', 'quota');
    quotaChips(p).forEach(function (q) {
      ul.appendChild(el('li', null, q));
    });
    c.appendChild(ul);

    if (opts.why) c.appendChild(el('p', 'why')).appendChild(document.createTextNode(opts.why));

    if (p.priceNote) c.appendChild(el('p', 'note', 'السعر ' + p.priceNote));

    var a = el('a', 'official', 'صفحة الباقة على ' + CARRIERS[p.carrier].name + ' ↗');
    a.href = p.source;
    a.target = '_blank';
    a.rel = 'noopener';
    c.appendChild(a);

    return c;
  }

  function summaryText(best, list, need) {
    if (!best) return '';
    var parts = [];
    parts.push('أرخص باقة بتغطي ' + gbLabel(need.gb) + ' جيجا و' + num(need.min) + ' دقيقة: ');
    return parts.join('');
  }

  function render() {
    var gb = parseFloat(document.getElementById('gb').value) || 0;
    var mins = parseInt(document.getElementById('min').value, 10) || 0;
    var budget = parseInt(document.getElementById('budget').value, 10) || 0;
    var need = { gb: gb, min: mins, budget: budget };

    try {
      localStorage.setItem('baqtek.need', JSON.stringify(need));
    } catch (e) {}

    var results = document.getElementById('results');
    results.innerHTML = '';

    var covering = PLANS.filter(function (p) { return fits(p, need); })
      .sort(function (a, b) { return a.price - b.price; });

    // cheapest covering plan per carrier, cheapest first
    var perCarrier = {};
    covering.forEach(function (p) {
      if (!perCarrier[p.carrier]) perCarrier[p.carrier] = p;
    });
    var list = Object.keys(perCarrier).map(function (k) { return perCarrier[k]; })
      .sort(function (a, b) { return a.price - b.price; });
    var missing = Object.keys(CARRIERS).filter(function (k) { return !perCarrier[k]; });

    if (!covering.length) {
      // nothing covers the usage: show the closest thing per carrier
      var closest = {};
      PLANS.forEach(function (p) {
        var r = ratio(p, need);
        if (!closest[p.carrier] || r > ratio(closest[p.carrier], need)) closest[p.carrier] = p;
      });
      var closestList = Object.keys(closest).map(function (k) { return closest[k]; })
        .sort(function (a, b) { return ratio(b, need) - ratio(a, need); });

      var box = el('div', 'empty');
      box.appendChild(el('h4', null, 'مفيش باقة من الأربعة بتغطي استهلاكك'));
      box.appendChild(el('p', null, 'أقرب حاجة لكل شركة، وكل واحدة مكتوب جنبها قد إيه من احتياجك بتغطيه. لو محتاج أكتر من كده، الباقات دي بتحتاج باقات إنترنت إضافية فوقها.'));
      results.appendChild(box);

      var wrap0 = el('div', 'cards');
      closestList.forEach(function (p) {
        var pct = Math.round(ratio(p, need) * 100);
        wrap0.appendChild(card(p, {
          why: 'بتغطي حوالي ' + pct + '% من اللي طلبته. الفرق بتكمله من رصيدك أو بباقة إنترنت زيادة.',
        }));
      });
      results.appendChild(wrap0);
      return;
    }

    var best = list[0];
    var bestOver = budget > 0 && best.price > budget;

    var summary = el('p', 'summary');
    summary.appendChild(document.createTextNode(
      'أرخص باقة بتغطي ' + gbLabel(need.gb) + ' جيجا و' + num(need.min) + ' دقيقة: '
    ));
    summary.appendChild(el('b', null, num(best.price) + ' جنيه'));
    summary.appendChild(document.createTextNode(' من ' + CARRIERS[best.carrier].name + '.'));
    results.appendChild(summary);

    if (missing.length) {
      var missNames = missing.map(function (k) { return CARRIERS[k].name; }).join(' و');
      results.appendChild(el('p', 'note',
        'مفيش باقة عند ' + missNames + ' بتغطي الاستهلاك ده، فهي مش ظاهرة تحت.'));
    }

    if (bestOver) {
      var w = el('div', 'empty');
      w.appendChild(el('h4', null, 'ميزانيتك (' + num(budget) + ' جنيه) أقل من أرخص باقة بتغطيك'));
      w.appendChild(el('p', null, 'أرخص حاجة بتغطي استهلاكك هي ' + best.name + ' بـ ' + num(best.price) +
        ' جنيه، يعني فرق ' + num(Math.round(best.price - budget)) + ' جنيه عن اللي حددته.'));
      results.appendChild(w);
    }

    var wrap = el('div', 'cards');
    list.forEach(function (p, i) {
      var why;
      if (i === 0) {
        why = 'أرخص واحدة في الأربعة اللي بتغطي احتياجك';
        if (list[1]) why += '، وبتوفرلك ' + num(Math.round(list[1].price - p.price)) + ' جنيه عن أقرب منافس';
        why += '.';
      } else {
        why = 'أرخص باقة عند ' + CARRIERS[p.carrier].name + ' بتغطي احتياجك، أغلى من الأرخص بـ ' +
          num(Math.round(p.price - list[0].price)) + ' جنيه.';
      }
      if (budget > 0) {
        why += p.price <= budget
          ? ' جوّه ميزانيتك بـ ' + num(Math.round(budget - p.price)) + ' جنيه.'
          : ' أغلى من ميزانيتك بـ ' + num(Math.round(p.price - budget)) + ' جنيه.';
      }

      wrap.appendChild(card(p, { best: i === 0, why: why }));
    });
    results.appendChild(wrap);

    var foot = el('p', 'note', 'الأسعار من صفحات الشركات بتاريخ ' + data.updated + '. الباقات الشهرية بتتجدد لوحدها، وبعضها بيحتاج ضريبة زيادة فوق السعر المكتوب.');
    results.appendChild(foot);
  }

  document.getElementById('calc').addEventListener('submit', function (e) {
    e.preventDefault();
    render();
  });

  document.getElementById('presets').addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    document.getElementById('gb').value = btn.dataset.gb;
    document.getElementById('min').value = btn.dataset.min;
    document.getElementById('budget').value = btn.dataset.budget;
    render();
  });

  document.getElementById('updated').textContent = data.updated;

  try {
    var saved = JSON.parse(localStorage.getItem('baqtek.need') || 'null');
    if (saved) {
      document.getElementById('gb').value = saved.gb;
      document.getElementById('min').value = saved.min;
      document.getElementById('budget').value = saved.budget;
    }
  } catch (e) {}

  render();
})();
