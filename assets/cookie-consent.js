(() => {
  const key = 'abode-analytics-preference';
  const lifetime = 180 * 24 * 60 * 60;
  const id = window.ABODE_CONFIG?.analyticsMeasurementId || '';
  const configured = /^G-[A-Z0-9]{6,}$/.test(id);
  let requested = false;
  let opener;

  function readPreference() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved?.expires > Date.now() && ['accept', 'decline'].includes(saved.choice)) return saved.choice;
    } catch {
      // A blocked or unavailable store leaves analytics off.
    }
  }

  function enableAnalytics() {
    if (!configured) return;
    window['ga-disable-' + id] = false;
    if (requested) return;
    requested = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    gtag('js', new Date());
    gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_expires: lifetime,
      cookie_update: false,
    });
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.append(tag);
  }

  function disableAnalytics() {
    if (configured) window['ga-disable-' + id] = true;
    const names = document.cookie.split(';').map(cookie => cookie.trim().split('=')[0]);
    for (const name of names.filter(name => name === '_ga' || name.startsWith('_ga_'))) {
      const expired = name + '=; Max-Age=0; Path=/';
      document.cookie = expired;
      const labels = location.hostname.split('.');
      for (let i = 0; i < labels.length - 1; i++) {
        document.cookie = expired + '; Domain=' + labels.slice(i).join('.');
      }
    }
  }

  const banner = document.createElement('section');
  banner.className = 'cookie-banner';
  banner.setAttribute('aria-labelledby', 'cookie-banner-title');
  banner.innerHTML = `
    <h2 id="cookie-banner-title" tabindex="-1">Analytics cookies</h2>
    <p>With your permission, Google Analytics helps us understand which pages people visit and how they use the site. <a href="privacy.html#analytics-cookies">Read about analytics cookies</a>.</p>
    <div class="cookie-banner-actions">
      <button type="button" data-cookie-choice="accept">Accept analytics</button>
      <button type="button" data-cookie-choice="decline">Decline analytics</button>
    </div>`;
  const saved = readPreference();
  banner.hidden = Boolean(saved);
  document.body.append(banner);

  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'cookie-settings';
  settings.textContent = 'Cookie settings';
  const footer = document.querySelector('.footer');
  const footerNav = footer?.querySelector('nav');
  (footerNav || footer || document.body).append(settings);
  settings.addEventListener('click', () => {
    opener = settings;
    banner.hidden = false;
    banner.querySelector('h2').focus();
  });
  banner.addEventListener('keydown', event => {
    if (event.key === 'Escape' && opener) {
      banner.hidden = true;
      opener.focus();
      opener = null;
    }
  });

  for (const button of banner.querySelectorAll('[data-cookie-choice]')) {
    button.addEventListener('click', () => {
      const choice = button.dataset.cookieChoice;
      try {
        localStorage.setItem(key, JSON.stringify({ choice, expires: Date.now() + lifetime * 1000 }));
      } catch {
        // The choice still applies to the current page.
      }
      if (choice === 'accept') enableAnalytics();
      else disableAnalytics();
      banner.hidden = true;
      (opener || settings).focus({ preventScroll: true });
      opener = null;
    });
  }
  if (saved === 'accept') enableAnalytics();
  else disableAnalytics();
})();
