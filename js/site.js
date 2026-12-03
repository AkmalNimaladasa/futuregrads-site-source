(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  /* Links to sections of the old one-page site go to their new pages */
  var OLD = { programmes: '/programmes/', why: '/why-us/', year: '/school-life/', story: '/why-us/#story',
              enquire: '/admissions/', faq: '/admissions/#faq', contact: '/contact/' };
  if ((location.pathname === '/' || location.pathname === '/index.html') && OLD[location.hash.slice(1)]) {
    location.replace(OLD[location.hash.slice(1)]);
    return;
  }

  /* Menu on phones and tablets */
  var menuBtn = document.querySelector('.menu-btn'), menu = $('mobile-menu');
  if (menuBtn && menu) {
    var setMenu = function (open) {
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.querySelector('span').textContent = open ? 'Close' : 'Menu';
      menuBtn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
      menu.hidden = !open;
    };
    menuBtn.addEventListener('click', function () { setMenu(menu.hidden); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 960 && !menu.hidden) setMenu(false); });
  }

  /* Header shadow once the page scrolls */
  var root = document.documentElement;
  var onScroll = function () { root.classList.toggle('scrolled', window.scrollY > 8); };
  onScroll(); window.addEventListener('scroll', onScroll, { passive: true });

  /* Reveal sections as they scroll into view */
  var reveals = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* Photo viewer (School life page) */
  var lb = $('lightbox');
  if (lb && lb.showModal) {
    var items = Array.prototype.slice.call(document.querySelectorAll('.g-item'));
    var lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), current = 0;
    var show = function (i) {
      current = (i + items.length) % items.length;
      var it = items[current];
      lbImg.src = it.getAttribute('data-full');
      lbImg.alt = it.querySelector('img').alt;
      lbCap.textContent = it.getAttribute('data-caption');
    };
    items.forEach(function (it, i) { it.addEventListener('click', function () { show(i); lb.showModal(); }); });
    lb.querySelector('.lb-close').addEventListener('click', function () { lb.close(); });
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') show(current + 1);
      if (e.key === 'ArrowLeft') show(current - 1);
    });
  }

  /* Optional analytics hook: every call to action carries data-cta */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-cta]') : null;
    if (a && window.dataLayer) window.dataLayer.push({ event: 'cta_click', cta: a.getAttribute('data-cta'), page: location.pathname });
  });

  /* Enquiry form (Admissions page): builds a ready-to-send WhatsApp message or email */
  var form = $('enquiry-form');
  if (!form) return;
  var WA = 'https://wa.me/94777579821?text=';
  var MAIL = 'mailto:futuregrads@gmail.com';
  var name = $('f-name'), phone = $('f-phone'), age = $('f-age'), programme = $('f-programme'),
      date = $('f-date'), msg = $('f-msg'), dateRow = $('f-date-row'),
      waBtn = $('send-whatsapp'), mailBtn = $('send-email'), status = $('form-status');

  var OPENERS = {
    visit: "Hi Future Grads! I'd like to book a school visit.",
    fees: "Hi Future Grads! Could you send me the current fees and class times?",
    call: "Hi Future Grads! Please call me back about admissions."
  };
  var SUBJECTS = { visit: 'School visit request', fees: 'Fees and class times', call: 'Call back request' };

  /* Pre-select a programme or request type from links like /admissions/?programme=LKG */
  var params = new URLSearchParams(location.search);
  var wanted = params.get('programme');
  if (wanted) {
    for (var i = 0; i < programme.options.length; i++) {
      if (programme.options[i].text.toLowerCase() === wanted.toLowerCase()) { programme.selectedIndex = i; break; }
    }
  }
  var wantedIntent = params.get('intent');
  if (wantedIntent && $('intent-' + wantedIntent)) $('intent-' + wantedIntent).checked = true;

  function intent() {
    var r = form.querySelector('input[name="intent"]:checked');
    return r ? r.value : 'visit';
  }
  function prettyDate(v) {
    var p = v.split('-');
    if (p.length !== 3) return v;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function compose() {
    var it = intent(), lines = [OPENERS[it], ''];
    if (name.value.trim()) lines.push('Parent: ' + name.value.trim());
    if (phone.value.trim()) lines.push('Phone: ' + phone.value.trim());
    if (age.value) lines.push("Child's age: " + age.value);
    lines.push('Programme: ' + (programme.value || 'Not sure yet'));
    if (it === 'visit' && date.value) lines.push('Preferred visit day: ' + prettyDate(date.value));
    if (msg.value.trim()) lines.push('Note: ' + msg.value.trim());
    return lines.join('\n');
  }
  function refresh() {
    var it = intent(), text = compose();
    dateRow.hidden = it !== 'visit';
    waBtn.href = WA + encodeURIComponent(text);
    mailBtn.href = MAIL + '?subject=' + encodeURIComponent(SUBJECTS[it] + (name.value.trim() ? ' from ' + name.value.trim() : '')) +
                   '&body=' + encodeURIComponent(text);
  }
  function setError(input, bad) {
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    $(input.id + '-err').hidden = !bad;
    if (bad) input.setAttribute('aria-describedby', input.id + '-err'); else input.removeAttribute('aria-describedby');
  }
  function validate() {
    var badName = name.value.trim().length < 2;
    var badPhone = phone.value.replace(/\D/g, '').length < 9;
    setError(name, badName); setError(phone, badPhone);
    if (badName) name.focus(); else if (badPhone) phone.focus();
    return !(badName || badPhone);
  }
  function onSend(e) {
    if (!validate()) { e.preventDefault(); status.hidden = true; return; }
    refresh();
    status.textContent = e.currentTarget === waBtn
      ? 'WhatsApp is opening with your message filled in. Press send there to reach us. If nothing opens, call 077 757 9821.'
      : 'Your email app is opening with your message filled in. Press send there to reach us. If nothing opens, write to futuregrads@gmail.com.';
    status.hidden = false;
  }

  var t = new Date();
  date.min = t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');

  form.addEventListener('input', function (e) {
    if ((e.target === name || e.target === phone) && e.target.getAttribute('aria-invalid') === 'true') setError(e.target, false);
    refresh();
  });
  form.addEventListener('change', refresh);
  form.addEventListener('submit', function (e) { e.preventDefault(); waBtn.click(); });
  waBtn.addEventListener('click', onSend);
  mailBtn.addEventListener('click', onSend);
  refresh();
})();
