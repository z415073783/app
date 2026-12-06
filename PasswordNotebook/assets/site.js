/* Password Memory Master — language switch
   Priority: ?lang=zh|en  >  stored choice  >  browser language (zh* -> zh, else en) */

(function () {
  var KEY = 'pmm-lang';

  function pick() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'zh' || q === 'en') return q;
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === 'zh' || saved === 'en') return saved;
    } catch (e) { /* private mode */ }
    var langs = navigator.languages || [navigator.language || 'en'];
    for (var i = 0; i < langs.length; i++) {
      var l = String(langs[i]).toLowerCase();
      if (l.indexOf('zh') === 0) return 'zh';
      if (l.indexOf('en') === 0) return 'en';
    }
    return 'en';
  }

  function apply(lang, remember) {
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('lang', lang === 'zh' ? 'zh-Hans' : 'en');
    document.title = lang === 'zh'
      ? document.documentElement.getAttribute('data-title-zh')
      : document.documentElement.getAttribute('data-title-en');
    var btn = document.querySelector('.lang-switch');
    if (btn) {
      btn.textContent = lang === 'zh' ? 'English' : '中文';
      btn.setAttribute('aria-label', lang === 'zh' ? 'Switch to English' : '切换到中文');
    }
    if (remember) {
      try { localStorage.setItem(KEY, lang); } catch (e) { /* ignore */ }
    }
  }

  apply(pick(), false);

  document.addEventListener('DOMContentLoaded', function () {
    // The initial call runs while parsing <head>, before the button exists.
    apply(document.documentElement.getAttribute('data-lang') || 'en', false);

    var btn = document.querySelector('.lang-switch');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-lang') === 'zh' ? 'en' : 'zh';
      apply(next, true);
      var url = new URL(location.href);
      url.searchParams.set('lang', next);
      history.replaceState(null, '', url.toString());
    });
  });
})();
