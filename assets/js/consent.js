/**
 * Consent management & conditional Google AdSense loader.
 * Blocks third-party advertising scripts until the user explicitly opts in,
 * offers equal Accept / Decline choices, and allows revoking consent at any time.
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'cookieConsent';
  var LEGACY_TRUE = 'true';
  var ACCEPTED = 'accepted';
  var REJECTED = 'rejected';

  var scriptEl = document.currentScript;
  var rootPath = (scriptEl && scriptEl.dataset.root) || './';
  var adsenseClient = scriptEl && scriptEl.dataset.adsenseClient;
  var adsenseLoaded = false;

  function getConsent() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      if (val === LEGACY_TRUE) {
        localStorage.setItem(STORAGE_KEY, ACCEPTED);
        return ACCEPTED;
      }
      if (val === ACCEPTED || val === REJECTED) {
        return val;
      }
    } catch (_) {
      // Storage disabled or blocked; treat as undecided
    }
    return null;
  }

  function setConsent(value) {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch (_) {
      // Ignore storage errors in private browsing
    }
  }

  function loadAdSense() {
    if (!adsenseClient || adsenseLoaded) return;
    adsenseLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(adsenseClient);
    s.crossOrigin = 'anonymous';
    document.head.appendChild(s);
  }

  function ensureBanner() {
    var existing = document.getElementById('cookie-banner');
    if (existing) return existing;

    var banner = document.createElement('div');
    banner.id = 'cookie-banner';
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-modal', 'false');
    banner.setAttribute('aria-labelledby', 'cookie-banner-title');
    banner.setAttribute('aria-describedby', 'cookie-banner-desc');

    var content = document.createElement('div');
    content.className = 'cookie-banner-content';

    var title = document.createElement('div');
    title.id = 'cookie-banner-title';
    title.className = 'cookie-banner-title';
    title.textContent = 'Cookie & Advertising Preferences';

    var desc = document.createElement('p');
    desc.id = 'cookie-banner-desc';
    desc.appendChild(
      document.createTextNode(
        'We use cookies for third-party advertising (Google AdSense) to help keep our tools free. No advertising scripts run unless you accept. You can change your choice anytime in our '
      )
    );

    var privacyLink = document.createElement('a');
    privacyLink.href = rootPath + 'privacy/';
    privacyLink.textContent = 'Privacy Policy';
    desc.appendChild(privacyLink);
    desc.appendChild(document.createTextNode('.'));

    content.appendChild(title);
    content.appendChild(desc);

    var buttons = document.createElement('div');
    buttons.className = 'cookie-banner-buttons';

    var declineBtn = document.createElement('button');
    declineBtn.type = 'button';
    declineBtn.id = 'cookie-decline';
    declineBtn.className = 'btn btn-secondary cookie-btn';
    declineBtn.textContent = 'Decline';

    var acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.id = 'cookie-accept';
    acceptBtn.className = 'btn btn-primary cookie-btn';
    acceptBtn.textContent = 'Accept';

    buttons.appendChild(declineBtn);
    buttons.appendChild(acceptBtn);

    banner.appendChild(content);
    banner.appendChild(buttons);
    document.body.appendChild(banner);

    acceptBtn.addEventListener('click', function () {
      setConsent(ACCEPTED);
      banner.classList.remove('active');
      updateStatusBadges();
      loadAdSense();
    });

    declineBtn.addEventListener('click', function () {
      var wasLoaded = adsenseLoaded;
      setConsent(REJECTED);
      banner.classList.remove('active');
      updateStatusBadges();
      if (wasLoaded) {
        window.location.reload();
      }
    });

    return banner;
  }

  function showBanner() {
    var banner = ensureBanner();
    requestAnimationFrame(function () {
      banner.classList.add('active');
    });
  }

  function updateStatusBadges() {
    var state = getConsent();
    var label = state === ACCEPTED
      ? 'Accepted (Advertising cookies enabled)'
      : state === REJECTED
        ? 'Declined (Advertising cookies disabled)'
        : 'Not set yet (Advertising cookies disabled)';
    document.querySelectorAll('[data-cookie-status]').forEach(function (el) {
      el.textContent = label;
    });
  }

  function init() {
    var consent = getConsent();

    if (consent === ACCEPTED) {
      loadAdSense();
    } else if (consent === null && adsenseClient) {
      setTimeout(showBanner, 800);
    }

    document.querySelectorAll('[data-cookie-settings]').forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        showBanner();
      });
    });

    updateStatusBadges();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
