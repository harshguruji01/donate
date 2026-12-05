/**
 * ============================================================================
 * HarshGuruJi Universal Loading Lines Engine (@ruhith369 / 21st.dev)
 * ============================================================================
 * High-performance, zero-dependency loading animation and overlay engine.
 * Renders oscillating rainbow spectrum bars with luminous letter-wave text.
 * ============================================================================
 */
(function(window, document) {
  'use strict';

  if (!window || !document) return;
  if (window.__HARSH_LOADING_LINES_ACTIVE__) return;
  window.__HARSH_LOADING_LINES_ACTIVE__ = true;

  // 5-Color HarshGuruJi Logo Palette (Green, Blue, Purple, Red, Gold)
  var LOGO_COLORS = ['#30B050', '#1070F0', '#7030D0', '#F03030', '#F0B010'];
  var BAR_COLORS = LOGO_COLORS;
  var BTN_COLORS = LOGO_COLORS;

  /**
   * Escape HTML entities to prevent XSS
   */
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * Render HTML for the Loading Lines component
   * @param {string} text Primary heading word (e.g. "Loading", "Authenticating")
   * @param {string} subtext Contextual message (optional)
   * @param {string} variant CSS modifier ('', 'compact', etc.)
   */
  function renderHarshLoader(text, subtext, variant) {
    text = text || 'Loading';
    subtext = subtext || '';
    variant = variant || '';

    var segs = '';
    for (var i = 0; i < BAR_COLORS.length; i++) {
      var segDelay = (i * 0.11).toFixed(2);
      segs += '<span class="hg-worm-seg" style="--seg-c:' + BAR_COLORS[i] + '; --seg-d:-' + segDelay + 's;"></span>';
    }

    var chars = '';
    var letters = text.split('');
    for (var j = 0; j < letters.length; j++) {
      var charDelay = (j * 0.08).toFixed(2);
      var displayChar = letters[j] === ' ' ? '&nbsp;' : escapeHtml(letters[j]);
      chars += '<span class="hg-ll-char" style="--char-d:' + charDelay + 's;">' + displayChar + '</span>';
    }

    var subHtml = subtext ? '<div class="hg-loading-subtitle">' + escapeHtml(subtext) + '</div>' : '';

    return (
      '<div class="hg-loading-lines-wrapper ' + variant + '">' +
        '<div class="hg-worm-loader" aria-hidden="true">' + segs + '</div>' +
        '<div class="hg-loading-lines-label">' + chars + '</div>' +
        subHtml +
      '</div>'
    );
  }

  /**
   * Render micro 5-color worm dots for buttons and inline badges
   */
  function renderHarshBtnSpinner() {
    var bars = '';
    for (var i = 0; i < BTN_COLORS.length; i++) {
      var delay = (i * 0.1).toFixed(2);
      bars += '<span class="hg-btn-bar" style="background:' + BTN_COLORS[i] + '; --bar-d:-' + delay + 's;"></span>';
    }
    return '<span class="hg-btn-loading-lines">' + bars + '</span>';
  }

  /**
   * Ensure Global Overlay container exists in DOM
   */
  function getOrCreateOverlay() {
    var overlay = document.getElementById('hg-global-loader');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'hg-global-loader';
      overlay.className = 'hg-loader-overlay';
      overlay.setAttribute('aria-live', 'polite');
      overlay.setAttribute('role', 'status');
      if (document.body) {
        document.body.appendChild(overlay);
      } else {
        document.addEventListener('DOMContentLoaded', function() {
          if (!document.getElementById('hg-global-loader')) {
            document.body.appendChild(overlay);
          }
        });
      }
    }
    return overlay;
  }

  /**
   * Show Fullscreen Global Loading Overlay
   */
  function showHarshLoader(text, subtext) {
    var overlay = getOrCreateOverlay();
    if (overlay) {
      overlay.innerHTML = renderHarshLoader(text || 'Loading', subtext || '');
      void overlay.offsetWidth;
      overlay.classList.add('active');
    }
  }

  /**
   * Hide Fullscreen Global Loading Overlay
   */
  function hideHarshLoader() {
    var overlay = document.getElementById('hg-global-loader');
    if (overlay) {
      overlay.classList.remove('active');
    }
  }

  /**
   * Auto-upgrade any legacy .spinner elements on the page
   */
  function upgradeLegacySpinners() {
    try {
      var spinners = document.querySelectorAll('.spinner:not(.hg-spectrum-spinner), .btn-spinner:not(.hg-spectrum-spinner)');
      for (var i = 0; i < spinners.length; i++) {
        var sp = spinners[i];
        sp.classList.add('hg-spectrum-spinner');
        if (!sp.innerHTML.trim() || sp.innerHTML.indexOf('hg-btn-loading-lines') === -1) {
          sp.innerHTML = renderHarshBtnSpinner();
        }
      }
    } catch(e) {}
  }

  /**
   * Auto-upgrade container loading states (#loading-state, #initialLoader, etc.)
   */
  function upgradeLoadingContainers() {
    try {
      var containerSelectors = [
        '#loading-state:not(.hg-upgraded-container)',
        '#initialLoader:not(.hg-upgraded-container)',
        '#settings-loading:not(.hg-upgraded-container)',
        '.loading-spinner:not(.hg-upgraded-container)',
        '.thought-loading:not(.hg-upgraded-container)',
        '.news-loading:not(.hg-upgraded-container)',
        '.wiki-loading:not(.hg-upgraded-container)'
      ];
      var containers = document.querySelectorAll(containerSelectors.join(', '));
      for (var i = 0; i < containers.length; i++) {
        var el = containers[i];
        el.classList.add('hg-upgraded-container');
        var subText = '';
        var heading = el.querySelector('h1, h2, h3, h4, p');
        if (heading) {
          subText = heading.textContent.trim();
        }
        if (!subText && el.getAttribute('data-loading-text')) {
          subText = el.getAttribute('data-loading-text');
        }
        el.innerHTML = renderHarshLoader('Loading...', subText || 'Please wait while resources are securely loaded...', 'compact');
      }
    } catch(e) {}
  }

  // Export functions to window
  window.renderHarshLoader = renderHarshLoader;
  window.renderHarshBtnSpinner = renderHarshBtnSpinner;
  window.showHarshLoader = showHarshLoader;
  window.hideHarshLoader = hideHarshLoader;

  /**
   * Progressive Flux Upload Bar Helper (Books, Music, APK, Assets)
   */
  window.showFluxUploadBar = function (pct, customLabel) {
    var box = document.getElementById('hg-flux-upload-toast');
    if (!box && document.body) {
      box = document.createElement('div');
      box.id = 'hg-flux-upload-toast';
      box.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:999999;width:min(460px,92vw);padding:16px 20px;border-radius:16px;background:var(--cc-card,#172019);border:1px solid var(--cc-border-strong,#324238);box-shadow:0 20px 50px rgba(0,0,0,0.65);backdrop-filter:blur(16px);display:flex;flex-direction:column;gap:10px;';
      box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;font-size:0.9rem;font-weight:700;color:var(--cc-text,#E7EEE9);">' +
          '<span id="hg-flux-phase-label">uploading</span>' +
          '<span id="hg-flux-pct-label" style="color:#74e1ff;font-family:JetBrains Mono,monospace;">0%</span>' +
        '</div>' +
        '<div class="hg-flux-track"><div id="hg-flux-toast-fill" class="hg-flux-fill" style="width:0%;"></div></div>';
      document.body.appendChild(box);
    }
    if (!box) return;
    box.style.display = 'flex';
    var p = Math.min(100, Math.max(0, Math.round(Number(pct) || 0)));
    var phase = customLabel || (p >= 100 ? 'complete' : p >= 75 ? 'finalizing' : p >= 40 ? 'processing' : 'uploading');
    var lbl = document.getElementById('hg-flux-phase-label');
    var pctEl = document.getElementById('hg-flux-pct-label');
    var fill = document.getElementById('hg-flux-toast-fill');
    if (lbl) lbl.textContent = phase;
    if (pctEl) pctEl.textContent = p + '%';
    if (fill) fill.style.width = p + '%';
  };

  window.hideFluxUploadBar = function () {
    var box = document.getElementById('hg-flux-upload-toast');
    if (box) box.style.display = 'none';
  };

  // Also alias common helpers
  window.showLoader = showHarshLoader;
  window.hideLoader = hideHarshLoader;
  window.showLoading = showHarshLoader;
  window.hideLoading = hideHarshLoader;

  // Event Listeners for global signals
  window.addEventListener('harsh:show-loader', function(e) {
    var detail = (e && e.detail) || {};
    showHarshLoader(detail.text || 'Loading', detail.subtext || '');
  });

  window.addEventListener('harsh:hide-loader', function() {
    hideHarshLoader();
  });

  function runAllUpgrades() {
    getOrCreateOverlay();
    upgradeLegacySpinners();
    upgradeLoadingContainers();
  }

  // Run DOM upgrade on load and periodically for dynamic elements
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', runAllUpgrades);
  } else {
    runAllUpgrades();
  }

  // Observe dynamically added spinners or loaders
  try {
    if (window.MutationObserver && document.documentElement) {
      var observer = new MutationObserver(function(mutations) {
        var needsUpgrade = false;
        for (var i = 0; i < mutations.length; i++) {
          if (mutations[i].addedNodes && mutations[i].addedNodes.length > 0) {
            needsUpgrade = true;
            break;
          }
        }
        if (needsUpgrade) {
          upgradeLegacySpinners();
          upgradeLoadingContainers();
        }
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
  } catch (e) {}

})(typeof window !== 'undefined' ? window : this, typeof document !== 'undefined' ? document : null);
