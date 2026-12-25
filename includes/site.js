/* ============================================================
   СПІЛЬНИЙ СКРИПТ САЙТУ
   1) Підвантажує шапку та підвал (includes/header.html, includes/footer.html)
      у елементи <div data-include="header"></div> / <div data-include="footer"></div>
   2) Накладає спільну поведінку: мобільне меню, navbar при скролі,
      плавний скрол, динамічний рік, анімація появи блоків
   3) Завантажує config.json і заповнює всі data-config елементи
      (ціни, телефони, графік, адреса, соцмережі) на будь-якій сторінці

   Підключення на сторінці:
     <link rel="stylesheet" href="includes/site.css">
     <script src="includes/site.js" defer></script>
   ============================================================ */
(function() {
  'use strict';

  /* ---------- 0. БАЗОВИЙ ШЛЯХ САЙТУ ----------
     Визначається з URL самого скрипта (.../includes/site.js),
     тому однаково працює і з кореня, і з підпапок (наприклад /otsyfrovka-video-kyiv/). */
  var BASE = (function() {
    var s = document.currentScript || document.getElementsByTagName('script')[document.getElementsByTagName('script').length - 1];
    var m = (s && s.src ? s.src : '').match(/^(.*)\/includes\//);
    return m ? m[1] + '/' : '/';
  })();

  /* ---------- 1. ВСТАВЛЕННЯ ШАПКИ ТА ПІДВАЛА ---------- */
  function injectInclude(name) {
    var host = document.querySelector('[data-include="' + name + '"]');
    if (!host) return Promise.resolve();
    return fetch(BASE + 'includes/' + name + '.html', { cache: 'no-store' })
      .then(function(r) {
        if (!r.ok) throw new Error(name + ': HTTP ' + r.status);
        return r.text();
      })
      .then(function(html) {
        host.innerHTML = html;
        // На підсторінках якірні посилання (#services тощо) ведуть на головну
        if (!document.getElementById('services')) {
          host.querySelectorAll('a[href^="#"]').forEach(function(a) {
            a.setAttribute('href', BASE + 'index.html' + a.getAttribute('href'));
          });
        }
        // Якщо сторінка відкрита з підпапки — піднімаємо відносні шляхи до кореня сайту
        if (BASE !== '/') {
          host.querySelectorAll('img[src]').forEach(function(im) {
            var src = im.getAttribute('src');
            if (!/^(https?:|\/|data:)/.test(src)) im.setAttribute('src', BASE + src);
          });
          host.querySelectorAll('a[href]').forEach(function(a) {
            var h = a.getAttribute('href');
            if (/^(https?:|\/|#|mailto:|tel:)/.test(h)) return;
            if (h.indexOf(BASE) === 0) return;
            a.setAttribute('href', BASE + h);
          });
        }
      })
      .catch(function(err) {
        console.error('Не вдалося завантажити includes/' + name + '.html:', err);
      });
  }

  /* ---------- 2. СПІЛЬНА ПОВЕДІНКА ---------- */
  function initBehaviour() {
    // Navbar — фон при скролі
    var navbar = document.getElementById('navbar');
    if (navbar) {
      var onScroll = function() { navbar.classList.toggle('scrolled', window.scrollY > 40); };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Кнопка «догори» — правий нижній кут, повертає на початок (hero). На всіх сторінках.
    var toTop = document.createElement('button');
    toTop.type = 'button';
    toTop.className = 'to-top';
    toTop.setAttribute('aria-label', 'Повернутися на початок сторінки');
    toTop.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5"/><path d="M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(toTop);
    var toggleToTop = function() { toTop.classList.toggle('visible', window.scrollY > 300); };
    window.addEventListener('scroll', toggleToTop, { passive: true });
    toggleToTop();
    toTop.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Мобільне меню
    var burger = document.getElementById('burger');
    var mobileMenu = document.getElementById('mobileMenu');
    if (burger && mobileMenu) {
      burger.addEventListener('click', function() {
        mobileMenu.classList.toggle('active');
        burger.classList.toggle('active');
      });
      mobileMenu.querySelectorAll('a').forEach(function(a) {
        a.addEventListener('click', function() {
          mobileMenu.classList.remove('active');
          burger.classList.remove('active');
        });
      });
    }

    // Динамічний рік та стаж
    var cy = document.getElementById('currentYear');
    if (cy) cy.textContent = new Date().getFullYear();
    var ye = document.getElementById('yearsExp');
    if (ye) ye.textContent = new Date().getFullYear() - 2009;

    // Дата актуальності цін біля заголовка "Ціни та послуги"
    var pd = document.getElementById('pricingDate');
    if (pd) {
      try {
        pd.textContent = '(актуальні на ' + new Date().toLocaleDateString('uk-UA') + ')';
      } catch (e) {
        var d = new Date();
        pd.textContent = '(актуальні на ' + ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear() + ')';
      }
    }

    // Дата оновлення сторінки політики конфіденційності — завжди поточна
    var prd = document.getElementById('privacyDate');
    if (prd) {
      try {
        prd.textContent = new Date().toLocaleDateString('uk-UA');
      } catch (e) {
        var pday = new Date();
        prd.textContent = ('0' + pday.getDate()).slice(-2) + '.' + ('0' + (pday.getMonth() + 1)).slice(-2) + '.' + pday.getFullYear();
      }
    }

    // Плавна поява блоків (в т.ч. кроки "Порядок роботи")
    var reveals = document.querySelectorAll('.reveal, .steps-grid .step');
    if (reveals.length && 'IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -40px 0px' });
      reveals.forEach(function(el) { observer.observe(el); });
    }

    // Плавний скрол до якорів з відступом на шапку
    document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
      anchor.addEventListener('click', function(e) {
        var href = anchor.getAttribute('href');
        if (href === '#') return;
        var target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          var top = target.getBoundingClientRect().top + window.pageYOffset - 80;
          window.scrollTo({ top: top, behavior: 'smooth' });
        }
      });
    });

    // Звук при наведенні на зображення касет (розділ "Послуги") — статичний контент сторінки
    attachSound(document, '.cassette-img');
  }

  /* ---------- 2b. ЗВУК: короткий клік при наведенні на рядок ціни ---------- */
  var audioCtx = null;
  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (e) { return null; }
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(function(){});
    return audioCtx;
  }
  function playHoverTick() {
    var ctx = ensureAudio();
    if (!ctx || ctx.state !== 'running') return; // браузер ще не дозволив звук — мовчки пропускаємо
    var t = ctx.currentTime;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2100, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.06);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t); osc.stop(t + 0.09);
  }
  function attachSound(root, selector) {
    // не граємо користувачам з вимкненою анімацією
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    Array.prototype.forEach.call(root.querySelectorAll(selector), function(row) {
      row.addEventListener('mouseenter', playHoverTick);
    });
  }

  /* ---------- 3. CONFIG.JSON ---------- */
  function applyConfig(cfg) {
    var phoneSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
    var tgSvg = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg>';
    var viberSvg = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.2c-5.6 0-10.2 3.9-10.2 8.7 0 2.8 1.5 5.3 3.9 6.9v4.1c0 .5.5.7.9.4l4-2.6c.5.1 1 .1 1.4.1 5.6 0 10.2-3.9 10.2-8.9S17.6 1.2 12 1.2z"/><path fill="#fff" d="M9.1 6.7c.3-.2.6-.1.8.1l1 1.3c.2.2.2.5 0 .7l-.4.4c-.1.2-.2.3 0 .5.4.7 1 1.3 1.7 1.7.2.1.4.1.5 0l.4-.4c.2-.2.5-.2.7 0l1.3 1c.2.2.3.5.1.8l-.5.6c-.4.4-.9.6-1.4.5-1.8-.5-3.4-2.1-3.9-3.9-.2-.5 0-1.1.4-1.5l.3-.3z"/></svg>';
    var waSvg = '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.9a10.1 10.1 0 0 0-8.7 15.2L1.9 22.1l5.1-1.3A10.1 10.1 0 1 0 12 1.9zm0 1.8a8.3 8.3 0 1 1-4.3 15.4l-.3-.2-3 .8.8-2.9-.2-.3A8.3 8.3 0 0 1 12 3.7z"/><path fill="currentColor" d="M9.3 7.6c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.1s1 2.5 1.1 2.7c.2.2 1.9 2.9 4.6 3.9 2.2.8 2.6.6 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.4-.3l-1.6-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.2-.1-.9-.3-1.7-1-.6-.6-1-1.2-1.1-1.4-.1-.2 0-.3.1-.4l.4-.5c.1-.2.1-.3.2-.5 0-.2 0-.3-.1-.5l-.6-1.5z"/></svg>';

    // ===== ТЕЛЕФОНИ (hero, index.html) =====
    var hp = document.querySelector('[data-config="hero-phones"]');
    if (hp && cfg.phones) {
      var heroHtml = cfg.phones.map(function(p) {
        return '<a href="tel:' + p.tel + '" class="phone-btn">' +
          '<span class="phone-icon">' + phoneSvg + '</span>' +
          '<span class="phone-number">' + p.number + '</span></a>';
      }).join('');
      if (cfg.telegram) {
        heroHtml += '<a href="' + cfg.telegram.url + '" target="_blank" class="btn-telegram" data-config="hero-telegram">' + tgSvg + ' ' + cfg.telegram.label + '</a>';
      }
      if (cfg.viber && cfg.viber.url) {
        heroHtml += '<a href="' + cfg.viber.url + '" class="btn-viber" data-config="hero-viber">' + viberSvg + ' ' + (cfg.viber.label || 'Viber') + '</a>';
      }
      if (cfg.whatsapp && cfg.whatsapp.url) {
        heroHtml += '<a href="' + cfg.whatsapp.url + '" target="_blank" rel="noopener" class="btn-whatsapp" data-config="hero-whatsapp">' + waSvg + ' ' + (cfg.whatsapp.label || 'WhatsApp') + '</a>';
      }
      hp.innerHTML = heroHtml;
    }

    // ===== ТЕЛЕФОНИ (блок "Контакти", index.html) =====
    var cp = document.querySelector('[data-config="contact-phones"]');
    if (cp && cfg.phones) {
      cp.innerHTML = cfg.phones.map(function(p) {
        return '<a class="cm-value" href="tel:' + p.tel + '">' + p.number + '</a><br>';
      }).join('');
    }

    // ===== ТЕЛЕФОНИ (сторінка цін) =====
    var pp = document.getElementById('page-phones');
    if (pp && cfg.phones) {
      pp.innerHTML = cfg.phones.map(function(p) {
        return '<a href="tel:' + p.tel + '">' + p.number + '</a>';
      }).join('');
    }

    // ===== TELEGRAM (чат — hero та контакти) =====
    var ct = document.querySelector('[data-config="contact-telegram"]');
    if (ct && cfg.telegram) { ct.href = cfg.telegram.url; ct.textContent = 'Написати в Telegram'; }
    var pt = document.querySelector('[data-config="page-telegram"]');
    if (pt && cfg.telegram) { pt.href = cfg.telegram.url; }
    // Telegram канал — лише футер
    document.querySelectorAll('[data-config="telegram-channel"]').forEach(function(a) {
      if (cfg.telegram) {
        a.href = cfg.telegram.channelUrl || cfg.telegram.url;
        if (cfg.telegram.channelLabel) a.textContent = cfg.telegram.channelLabel;
      }
    });

    // ===== ФУТЕР: ТЕЛЕФОНИ =====
    var fc = document.getElementById('footer-contacts');
    if (fc && cfg.phones) {
      fc.querySelectorAll('li.fphone').forEach(function(li) { li.remove(); });
      var tgA = fc.querySelector('[data-config="social-telegram"]');
      var tgLi = tgA ? tgA.closest('li') : null;
      cfg.phones.forEach(function(p) {
        var li = document.createElement('li');
        li.className = 'fphone';
        li.innerHTML = '<a href="tel:' + p.tel + '">' + p.number + '</a>';
        fc.insertBefore(li, tgLi);
      });
    }

    // ===== СОЦМЕРЕЖІ (усі data-config="social-*") =====
    if (cfg.social) {
      [['social-telegram', cfg.social.telegram],
       ['social-youtube', cfg.social.youtube],
       ['social-facebook', cfg.social.facebook],
       ['social-instagram', cfg.social.instagram]].forEach(function(pair) {
        var key = pair[0], url = pair[1];
        if (!url) return;
        document.querySelectorAll('[data-config="' + key + '"]').forEach(function(a) {
          a.href = url;
        });
      });
    }

    // ===== ГРАФІК РОБОТИ =====
    if (cfg.schedule) {
      var sw = document.querySelector('[data-config="schedule-weekdays"]');
      if (sw) sw.textContent = cfg.schedule.weekdays;
      var swe = document.querySelector('[data-config="schedule-weekends"]');
      if (swe) swe.textContent = cfg.schedule.weekends;
      var pw = document.querySelector('[data-config="page-schedule-weekdays"]');
      if (pw) pw.textContent = cfg.schedule.weekdays;
      var pe = document.querySelector('[data-config="page-schedule-weekends"]');
      if (pe) pe.textContent = cfg.schedule.weekends;
    }

    // ===== АДРЕСА =====
    if (cfg.address) {
      var ca = document.querySelector('[data-config="contact-address"]');
      if (ca) ca.innerHTML = (cfg.address.full || '').replace(/\n/g, '<br>');
      var ma = document.querySelector('[data-config="map-address"]');
      if (ma) ma.textContent = cfg.address.short;
      var pa = document.querySelector('[data-config="page-address"]');
      if (pa) pa.textContent = cfg.address.full;
    }

    // ===== FAQ: адреса + графік =====
    var fa = document.querySelector('[data-config="faq-address-schedule"]');
    if (fa && cfg.address && cfg.schedule) {
      fa.textContent = cfg.address.full + '. ' + cfg.schedule.weekdays;
    }

    // ===== ЦІНИ =====
    var pc = document.querySelector('[data-config="pricing"]');
    if (pc && cfg.pricing) {
      // Підсвітка рядка з ціною для типу касети цієї сторінки (data-format="vhs" тощо)
      // Кожен рядок таблиці належить до "родини" форматів
      var pageFormat = document.body.getAttribute('data-format');
      var rowFamily = function(f) {
        if (/vhs/.test(f)) return 'vhs';
        if (/hi8|video8|digital8/.test(f)) return 'hi8';
        if (/minidv/.test(f)) return 'minidv';
        if (/betacam/.test(f)) return 'betacam';
        if (/бобін/.test(f)) return 'bobina';
        if (/аудіо/.test(f)) return 'audio';
        if (/minidisc/.test(f)) return 'minidisc';
        if (/сканування|фото/.test(f)) return 'photo';
        return '';
      };
      var matchFormat = function(fmt) {
        return !!pageFormat && rowFamily(fmt.toLowerCase()) === pageFormat;
      };
      // Сторінка послуги для кожного рядка таблиці цін
      var rowLink = {
        'vhs': BASE + 'ocyfrovka-vhs.html',
        'hi8': BASE + 'ocyfrovka-hi8.html',
        'minidv': BASE + 'ocyfrovka-minidv.html',
        'betacam': BASE + 'ocyfrovka-betacam.html',
        'audio': BASE + 'ocyfrovka-audio.html',
        'bobina': BASE + 'ocyfrovka-bobina.html',
        'minidisc': BASE + 'ocyfrovka-minidisc.html',
        'photo': BASE + 'skanuvannia-foto-ta-slaidiv.html'
      };
      var tapeSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="12" r="2"/></svg>';
      var reelSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/></svg>';
      var audioSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
      var betaSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/><line x1="17" y1="17" x2="22" y2="17"/></svg>';
      var mdSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/></svg>';
      var dvSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>';
      var scanSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
      var hi8Svg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="12" rx="3"/><circle cx="8.5" cy="13" r="2.2"/><circle cx="15.5" cy="13" r="2.2"/><path d="M10.7 13h2.6"/><path d="M5 7V5h4v2"/><path d="M15 7V5h4v2"/></svg>';
      var svgs = [tapeSvg, hi8Svg, dvSvg, audioSvg, reelSvg, betaSvg, mdSvg, scanSvg];
      svgs[4] = reelSvg; // Магнітні аудіо бобіни — котушка
      pc.innerHTML = cfg.pricing.map(function(row, i) {
        var tag = row.tag ? ' <span class="tag">' + row.tag + '</span>' : '';
        var svg = svgs[i] || svgs[0];
        var family = rowFamily(row.format.toLowerCase());
        var hl = matchFormat(row.format) ? ' highlighted' : '';
        var href = rowLink[family];
        var open = href ? '<a class="pricing-row' + hl + '" href="' + href + '" aria-label="' + row.format + ' — ціна та деталі">' : '<div class="pricing-row' + hl + '">';
        var close = href ? '</a>' : '</div>';
        return open +
          '<div class="fmt">' + svg + ' ' + row.format + tag + '</div>' +
          '<div class="pr">' + row.price + ' ₴ <small>' + row.unit + '</small></div>' +
        close;
      }).join('');
      attachSound(pc, '.pricing-row');
    }

    // ===== КАЛЬКУЛЯТОР ЦІН У HERO (index.html) =====
    initPriceCalc(cfg);
  }

  /* Калькулятор: ціна за годину × (години + хвилини), час округлюється до 10 хв,
     мінімальне замовлення 1 година. Хвилини понад 59 автоматично переводяться
     в години (90 хв = 1 год 30 хв). Ціни й формати беруться з config.json.
     Від 15 годин діє знижка 10%. */
  var CALC_DISCOUNT_FROM_HOURS = 15;
  var CALC_DISCOUNT_RATE = 0.10;

  function initPriceCalc(cfg) {
    var sel = document.getElementById('calcFormat');
    var hoursEl = document.getElementById('calcHours');
    var minsEl = document.getElementById('calcMinutes');
    var totalEl = document.getElementById('calcTotal');
    var oldEl = document.getElementById('calcOld');
    var breakdownEl = document.getElementById('calcBreakdown');
    var noteEl = document.getElementById('calcNote');
    if (!sel || !hoursEl || !minsEl || !totalEl || !breakdownEl) return;

    var hourly = (cfg.pricing || []).filter(function(r) {
      return r.unit && r.unit.indexOf('год') !== -1 && parseFloat(r.price) > 0;
    });
    if (hourly.length) {
      sel.innerHTML = hourly.map(function(r) {
        return '<option value="' + parseFloat(r.price) + '">' + r.format + '</option>';
      }).join('');
    }

    // Примітка під калькулятором: час округлення + дата актуальності цін (як у розділі «Прозора вартість»)
    if (noteEl) {
      var today;
      try {
        today = new Date().toLocaleDateString('uk-UA');
      } catch (e) {
        var d = new Date();
        today = ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
      }
      // друга частина — з нового рядка
      noteEl.innerHTML = 'Час округлюється до 10 хвилин, мінімальне замовлення 1 година.<br>' +
        'Ціни актуальні на ' + today + '.';
    }

    var groupThousands = function(n) {
      return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    };

    /* Поле «Годин» стартує з 1 (мінімальне замовлення). Якщо людина починає
       вводити хвилини, а години ще не чіпала — скидаємо 1 на 0,
       щоб розрахунок ішов саме від хвилин. */
    var hoursTouched = false;

    var update = function() {
      var h = parseInt(hoursEl.value, 10);
      if (isNaN(h) || h < 0) h = 0;
      var m = parseInt(minsEl.value, 10);
      if (isNaN(m) || m < 0) m = 0;
      // Хвилини понад 59 переводимо в години: 90 хв = 1 год 30 хв, 180 хв = 3 год
      if (m > 59) { h += Math.floor(m / 60); m = m % 60; }
      m = Math.round(m / 10) * 10;   // округлення до 10 хвилин
      if (m >= 60) { h += 1; m = 0; }
      if (h + m / 60 < 1) { h = 1; m = 0; }   // мінімальне замовлення 1 година

      var price = parseFloat(sel.value) || 0;
      var hoursTotal = h + m / 60;
      var fullPrice = Math.round(price * hoursTotal);
      var discount = hoursTotal >= CALC_DISCOUNT_FROM_HOURS ? Math.round(fullPrice * CALC_DISCOUNT_RATE) : 0;
      var total = fullPrice - discount;
      totalEl.textContent = groupThousands(total) + ' ₴';
      // Стара (повна) ціна перекреслена — показуємо лише коли діє знижка
      if (oldEl) {
        if (discount > 0) {
          oldEl.textContent = groupThousands(fullPrice) + ' ₴';
          oldEl.hidden = false;
        } else {
          oldEl.textContent = '';
          oldEl.hidden = true;
        }
      }
      if (discount > 0) {
        breakdownEl.innerHTML = 'Рахуємо ' + h + ' год ' + m + ' хв · ' +
          '<span class="calc-discount">знижка ' + Math.round(CALC_DISCOUNT_RATE * 100) + '% (−' + groupThousands(discount) + ' ₴)</span>';
      } else {
        breakdownEl.textContent = 'Рахуємо ' + h + ' год ' + m + ' хв';
      }
    };

    /* При фокусі поле очищується, щоб не стирати старе число вручну.
       Якщо людина пішла з поля, нічого не ввівши, повертаємо попереднє значення. */
    [hoursEl, minsEl].forEach(function(el) {
      var prev = null;
      el.addEventListener('focus', function() {
        prev = el.value;
        if (el.value !== '') el.value = '';
        update();
      });
      el.addEventListener('blur', function() {
        if (el.value === '') el.value = (prev === null || prev === '') ? '0' : prev;
        prev = null;
        update();
      });
    });

    ['input', 'change'].forEach(function(ev) {
      hoursEl.addEventListener(ev, function() {
        hoursTouched = true;
        update();
      });
      minsEl.addEventListener(ev, function() {
        if (!hoursTouched && hoursEl.value !== '0') hoursEl.value = '0';
        update();
      });
      sel.addEventListener(ev, update);
    });
    update();
  }

  /* ---------- ЗАПУСК ---------- */
  function boot() {
    // Розблокування звуку першою взаємодією (політика автоплею браузерів)
    ['pointerdown', 'keydown', 'touchstart'].forEach(function(ev) {
      document.addEventListener(ev, ensureAudio, { once: true, passive: true });
    });

    // ВАЖЛИВО: спершу вставляються шапка/підвал, потім config
    // (інакше телефони футера не знаходять свій DOM і не підвантажуються)
    var includesReady = Promise.all([injectInclude('header'), injectInclude('footer')])
      .then(initBehaviour);

    var configReady = fetch(BASE + 'config.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function(r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      });

    Promise.all([includesReady, configReady])
      .then(function(results) { applyConfig(results[1]); })
      .catch(function(err) {
        console.error('Помилка завантаження config.json — дані на сторінці не оновлено. Перевірте синтаксис JSON:', err);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
