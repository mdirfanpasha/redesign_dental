(function () {
  'use strict';

  // Read preferred language from storage (default: 'en')
  const lang = localStorage.getItem('preferred_language') || 'en';
  window.currentLanguage = lang;

  // Set html attributes as early as possible to prevent layout shifts/flashes
  document.documentElement.setAttribute('lang', lang);
  if (lang === 'ar') {
    document.documentElement.setAttribute('dir', 'rtl');
  } else {
    document.documentElement.setAttribute('dir', 'ltr');
  }

  // Load language resource file synchronously if not English
  if (lang !== 'en') {
    document.write('<script src="/assets/js/i18n/' + lang + '.js"><\/script>');
  }

  // Helper to check if text is a placeholder or has value
  function translateText(text) {
    if (!text) return '';
    const cleanText = text.trim();
    if (!cleanText) return text;

    const dict = window.i18nTranslations && window.i18nTranslations[lang];
    if (dict && dict[cleanText]) {
      // Preserve whitespace around text
      const leadingSpace = text.match(/^\s*/)[0];
      const trailingSpace = text.match(/\s*$/)[0];
      return leadingSpace + dict[cleanText] + trailingSpace;
    }
    return text;
  }

  // Recursive DOM translation function
  function translateDOM(node) {
    if (lang === 'en') return;

    // Translate placeholder attributes
    if (node.placeholder && typeof node.placeholder === 'string') {
      const trans = translateText(node.placeholder);
      if (trans !== node.placeholder) {
        node.placeholder = trans;
      }
    }

    // Translate option values/text in select boxes
    if (node.tagName && node.tagName.toLowerCase() === 'option') {
      const trans = translateText(node.textContent);
      if (trans !== node.textContent) {
        node.textContent = trans;
      }
    }

    // Translate text nodes
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];
      if (child.nodeType === Node.TEXT_NODE) {
        const trans = translateText(child.nodeValue);
        if (trans !== child.nodeValue) {
          child.nodeValue = trans;
        }
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.tagName.toLowerCase();
        // Skip script, style, iframe, and turnstile elements
        if (tag !== 'script' && tag !== 'style' && tag !== 'iframe' && !child.classList.contains('cf-turnstile')) {
          translateDOM(child);
        }
      }
    }
  }

  // Global translate API
  window.translatePage = function () {
    if (lang !== 'en') {
      translateDOM(document.body);
    }
  };

  // Change language function
  window.changeLanguage = function (newLang) {
    if (newLang === window.currentLanguage) return;
    localStorage.setItem('preferred_language', newLang);
    window.location.reload();
  };

  // Run DOM translation once loaded
  document.addEventListener('DOMContentLoaded', function () {
    window.translatePage();

    // Watch for dynamic DOM changes (e.g., booking modal created)
    const observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            translateDOM(node);
          }
        });
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });

})();
