/* Alien Towing: call and lead tracking (Google Analytics 4).
   Sends only: which button, which phone line (es/en), where on the page, language, traffic source.
   Never sends names, phone numbers or anything a customer types. */
(function () {
  'use strict';
  var LINES = { '17046063696': 'es', '17046051318': 'en' };

  function remember(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function recall(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }

  /* Where did this visit come from? Decided once per visit, first page only. */
  (function setSource() {
    if (recall('at_src')) return;
    var q = new URLSearchParams(location.search), s = '';
    if (q.get('qr')) s = 'qr_' + q.get('qr');
    else if (q.get('utm_source')) s = q.get('utm_source');
    else if (q.get('gclid')) s = 'google_ads';
    else if (document.referrer) {
      try {
        var h = new URL(document.referrer).hostname.replace(/^www\./, '');
        if (h && h !== location.hostname.replace(/^www\./, '')) s = h;
      } catch (e) {}
    }
    remember('at_src', (s || 'direct').slice(0, 60));
  })();

  function pageLang() {
    try { if (typeof lang !== 'undefined' && lang) return String(lang).slice(0, 2); } catch (e) {}
    return (document.documentElement.lang || 'en').slice(0, 2);
  }

  function send(name, params) {
    params = params || {};
    params.lead_source = recall('at_src') || 'direct';
    params.page_path = location.pathname;
    params.page_lang = pageLang();
    params.transport_type = 'beacon';
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params); } catch (e) {}
  }

  function placement(a) {
    if (a.closest('.sticky-call, .sticky')) return 'sticky';
    if (a.closest('#leadModal')) return 'popup';
    if (a.closest('nav, header, .nav-phone')) return 'nav';
    if (a.closest('footer')) return 'footer';
    if (a.closest('.cta-lines')) return 'cta';
    if (a.closest('.call-2, .btn-call, .phone-number, .cta-phone')) return 'hero';
    return 'body';
  }

  /* Call taps, text taps and the language switch. Capture phase so it runs before the page navigates. */
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target : null;
    if (!el) return;
    if (el.closest('#langToggle')) { send('lang_toggle', { to_lang: pageLang() === 'es' ? 'en' : 'es' }); return; }
    var a = el.closest('a[href^="tel:"], a[href^="sms:"]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var num = href.split('?')[0].replace(/\D/g, '');
    send(href.indexOf('sms:') === 0 ? 'text_tap' : 'call_tap', { line: LINES[num] || 'other', placement: placement(a) });
  }, true);

  /* Form sends: only the form name and, when it is a dropdown, the service chosen. */
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f || f.tagName !== 'FORM') return;
    var svc = '', s = f.elements && f.elements.service;
    if (s && s.tagName === 'SELECT') svc = String(s.value || '').slice(0, 40);
    send('lead_form_send', { form_id: f.id || 'form', service: svc });
  }, true);

  /* QR code scans (links like /?qr=truck or /?qr=card). Once per visit. */
  var qr = new URLSearchParams(location.search).get('qr');
  if (qr && !recall('at_qr_sent')) { remember('at_qr_sent', '1'); send('qr_visit', { qr: qr.slice(0, 40) }); }
})();
