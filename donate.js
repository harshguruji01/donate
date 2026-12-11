/* ==========================================================================
 * SUPPORT HARSHGURUJI — DONATION ENGINE (Guest-First, Unlimited UPI)
 * ========================================================================== */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://wumdbpyhpblvgjttsbpv.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_xLqKY9N62MXb6ELG-5trig_RlJs_n-l';
  var LEDGER_EMAIL = 'admin_donate_ledger@webguruji.online';
  var SETTINGS_EMAIL = 'admin_donate_settings@webguruji.online';
  var THEME_KEY = 'hg_donate_theme';

  var DEFAULT_SETTINGS = {
    upiId: '9839780675@fam',
    payeeName: 'HarshGuruJi',
    heading: 'Choose Your Donation Amount',
    description: 'Every contribution matters. Choose an amount between ₹5 and ₹10,000 per transaction. Unlimited donations allowed, no account needed.'
  };

  var state = {
    amount: 100,
    settings: Object.assign({}, DEFAULT_SETTINGS),
    currentTx: null,
    ledger: []
  };

  var sbClient = null;
  function getSb() {
    if (!sbClient && window.supabase && typeof window.supabase.createClient === 'function') {
      sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    }
    return sbClient;
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function validateDonationAmount(raw) {
    if (raw === '' || raw === null || raw === undefined) {
      return { ok: false, error: 'Please enter a donation amount.' };
    }
    var num = Number(raw);
    var minA = Number(state.settings.minAmount) || 5;
    var maxA = Number(state.settings.maxAmount) || 10000;
    if (!Number.isFinite(num) || num <= 0) {
      return { ok: false, error: 'Minimum donation amount is ₹' + minA + '.' };
    }
    if (num < minA) {
      return { ok: false, error: 'Minimum donation amount is ₹' + minA + '.' };
    }
    if (num > maxA) {
      return { ok: false, error: 'Maximum donation amount per transaction is ₹' + maxA.toLocaleString('en-IN') + '.' };
    }
    return { ok: true, amount: Math.round(num) };
  }

  function generateTxRef() {
    var ts = Date.now().toString(36).toUpperCase();
    var rnd = Math.random().toString(36).substring(2, 7).toUpperCase();
    return 'DON_' + ts + '_' + rnd;
  }

  function buildUpiUri(amount, txRef) {
    var upi = state.settings.upiId || '9839780675@fam';
    var pn = state.settings.payeeName || 'HarshGuruJi';
    return 'upi://pay?pa=' + encodeURIComponent(upi) +
      '&pn=' + encodeURIComponent(pn) +
      '&am=' + encodeURIComponent(String(amount)) +
      '&cu=INR&tn=Donation&tr=' + encodeURIComponent(txRef);
  }

  function applyTheme(t) {
    var mode = t === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
    var icon = document.getElementById('don-theme-icon');
    var lbl = document.getElementById('don-theme-label');
    if (icon) icon.textContent = mode === 'light' ? '🌙' : '☀️';
    if (lbl) lbl.textContent = mode === 'light' ? 'Dark' : 'Light';
  }

  async function fetchLedgerAndSettings() {
    var sb = getSb();
    if (!sb) return;
    try {
      var resSet = await sb.from('user_ai_limits').select('plan_name').eq('email', SETTINGS_EMAIL).maybeSingle();
      if (resSet && resSet.data && resSet.data.plan_name) {
        var parsedSet = JSON.parse(resSet.data.plan_name);
        state.settings = Object.assign({}, DEFAULT_SETTINGS, parsedSet);
        applySettingsToUI();
      }
    } catch (e) {}

    try {
      var resLed = await sb.from('user_ai_limits').select('plan_name').eq('email', LEDGER_EMAIL).maybeSingle();
      if (resLed && resLed.data && resLed.data.plan_name) {
        state.ledger = JSON.parse(resLed.data.plan_name) || [];
      }
    } catch (e) {}

    renderVerifiedStats();
  }

  async function saveLedger(newLedger) {
    state.ledger = newLedger;
    var sb = getSb();
    if (!sb) throw new Error('Database connection unavailable.');
    var res = await sb.from('user_ai_limits').upsert({
      email: LEDGER_EMAIL,
      plan_name: JSON.stringify(newLedger),
      max_requests: newLedger.length,
      context_limit: 9999,
      is_active: true,
      updated_at: new Date().toISOString()
    }, { onConflict: 'email' });
    if (res && res.error) throw new Error(res.error.message || 'Could not save donation record.');
  }

  function applySettingsToUI() {
    var h = document.getElementById('don-heading');
    var d = document.getElementById('don-subheading');
    var pn = document.getElementById('pay-payee-name');
    var upi = document.getElementById('pay-upi-id');
    if (h && state.settings.heading) h.textContent = state.settings.heading;
    if (d && state.settings.description) d.textContent = state.settings.description;
    if (pn) pn.textContent = state.settings.payeeName || 'HarshGuruJi';
    if (upi) upi.textContent = state.settings.upiId || '9839780675@fam';
  }

  function renderVerifiedStats() {
    var verified = (state.ledger || []).filter(function (x) { return x.status === 'Verified'; });
    var totalAmt = verified.reduce(function (sum, x) { return sum + (Number(x.amount) || 0); }, 0);
    var c1 = document.getElementById('stat-total-donations');
    var c2 = document.getElementById('stat-total-amount');
    var c3 = document.getElementById('stat-success-tx');
    var sub = document.getElementById('stat-total-sub');
    if (c1) c1.textContent = String(verified.length);
    if (c2) c2.textContent = '₹' + totalAmt.toLocaleString('en-IN');
    if (c3) c3.textContent = String(verified.length);
    if (sub) {
      sub.textContent = verified.length === 0 ? 'Be the first verified supporter' : 'Verified community records';
    }
  }

  function updateSelectedAmountUI(amt) {
    state.amount = amt;
    var disp = document.getElementById('don-selected-display');
    if (disp) disp.textContent = '₹' + amt.toLocaleString('en-IN');
    document.querySelectorAll('.don-amt-btn').forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.getAttribute('data-amt')) === amt);
    });
    if (state.currentTx && state.currentTx.status === 'Awaiting Payment') {
      state.currentTx.amount = amt;
      refreshPaymentSectionUI();
    }
  }

  function refreshPaymentSectionUI() {
    var tx = state.currentTx;
    if (!tx) return;
    var uri = buildUpiUri(tx.amount, tx.txRef);
    var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=' + encodeURIComponent(uri);

    var elRef = document.getElementById('pay-tx-ref');
    var elQr = document.getElementById('pay-qr-img');
    var elCap = document.getElementById('pay-qr-caption');
    var elAmt = document.getElementById('pay-amount-display');
    var elUpiBtn = document.getElementById('btn-open-upi');
    var elBadge = document.getElementById('pay-status-badge');

    if (elRef) elRef.textContent = tx.txRef;
    if (elQr) elQr.src = qrUrl;
    if (elCap) elCap.textContent = 'Pay ₹' + tx.amount.toLocaleString('en-IN') + ' to ' + (state.settings.payeeName || 'HarshGuruJi');
    if (elAmt) elAmt.textContent = '₹' + tx.amount.toLocaleString('en-IN');
    if (elUpiBtn) elUpiBtn.href = uri;
    if (elBadge) elBadge.textContent = tx.status;
  }

  function showStatusScreen(tx) {
    var paySec = document.getElementById('don-payment-section');
    var statusSec = document.getElementById('don-status-section');
    if (paySec) paySec.classList.add('don-hidden');
    if (statusSec) statusSec.classList.remove('don-hidden');

    var iconWrap = document.getElementById('status-icon-wrap');
    var heading = document.getElementById('status-heading');
    var msg = document.getElementById('status-message');
    var refEl = document.getElementById('conf-tx-ref');
    var amtEl = document.getElementById('conf-amount');
    var stEl = document.getElementById('conf-status');
    var tmEl = document.getElementById('conf-time');

    if (refEl) refEl.textContent = tx.txRef;
    if (amtEl) amtEl.textContent = '₹' + Number(tx.amount).toLocaleString('en-IN');
    if (stEl) stEl.textContent = tx.status;
    if (tmEl) tmEl.textContent = new Date(tx.verifiedAt || tx.createdAt).toLocaleString('en-IN');

    if (tx.status === 'Verified') {
      if (iconWrap) { iconWrap.textContent = '✓'; iconWrap.style.borderColor = '#17C98B'; iconWrap.style.color = '#17C98B'; }
      if (heading) heading.textContent = 'Thank You for Your Support!';
      if (msg) msg.textContent = 'Your contribution is appreciated. Every donation helps support our ongoing journey.';
    } else if (tx.status === 'Rejected') {
      if (iconWrap) { iconWrap.textContent = '✕'; iconWrap.style.borderColor = '#EF5B6C'; iconWrap.style.color = '#EF5B6C'; }
      if (heading) heading.textContent = 'Verification Declined';
      if (msg) msg.textContent = tx.adminNote || 'This UTR could not be verified. Please double-check your UPI reference or try again.';
    } else {
      if (iconWrap) { iconWrap.textContent = '⏳'; iconWrap.style.borderColor = '#F2A43B'; iconWrap.style.color = '#F2A43B'; }
      if (heading) heading.textContent = 'Thank You! Submitted for Verification';
      if (msg) msg.textContent = 'Thank you! Your payment details have been submitted for verification. Status updates automatically once verified.';
    }
    statusSec.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve) {
      if (!file) return resolve('');
      if (file.size > 600000) return resolve(''); // Keep payload light
      var reader = new FileReader();
      reader.onload = function (e) { resolve(String(e.target.result || '')); };
      reader.onerror = function () { resolve(''); };
      reader.readAsDataURL(file);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    try { applyTheme(localStorage.getItem(THEME_KEY) || 'dark'); } catch (e) { applyTheme('dark'); }

    var themeBtn = document.getElementById('don-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var cur = document.documentElement.getAttribute('data-theme') || 'dark';
        applyTheme(cur === 'dark' ? 'light' : 'dark');
      });
    }

    // Preset amount clicks
    document.querySelectorAll('.don-amt-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var val = Number(btn.getAttribute('data-amt'));
        var input = document.getElementById('don-custom-amount');
        var err = document.getElementById('don-amount-error');
        if (input) input.value = String(val);
        if (err) err.style.display = 'none';
        updateSelectedAmountUI(val);
      });
    });

    // Custom amount input
    var customInput = document.getElementById('don-custom-amount');
    if (customInput) {
      customInput.addEventListener('input', function () {
        var check = validateDonationAmount(customInput.value);
        var err = document.getElementById('don-amount-error');
        if (!check.ok) {
          if (err) { err.textContent = check.error; err.style.display = 'block'; }
        } else {
          if (err) err.style.display = 'none';
          updateSelectedAmountUI(check.amount);
        }
      });
    }

    // Continue to Payment
    var contBtn = document.getElementById('don-continue-btn');
    if (contBtn) {
      contBtn.addEventListener('click', async function () {
        var check = validateDonationAmount(customInput ? customInput.value : state.amount);
        var err = document.getElementById('don-amount-error');
        if (!check.ok) {
          if (err) { err.textContent = check.error; err.style.display = 'block'; }
          return;
        }
        if (err) err.style.display = 'none';

        contBtn.disabled = true;
        try {
          await fetchLedgerAndSettings();
          var tx = {
            txRef: generateTxRef(),
            amount: check.amount,
            upiId: state.settings.upiId || '9839780675@fam',
            payeeName: state.settings.payeeName || 'HarshGuruJi',
            donorName: (document.getElementById('don-name')?.value || '').trim(),
            donorEmail: (document.getElementById('don-email')?.value || '').trim(),
            donorPhone: (document.getElementById('don-phone')?.value || '').trim(),
            message: (document.getElementById('don-message')?.value || '').trim(),
            anonymous: !!(document.getElementById('don-anonymous')?.checked),
            utr: '',
            screenshot: '',
            status: 'Awaiting Payment',
            verificationMethod: 'Manual UPI Verification',
            createdAt: new Date().toISOString(),
            verifiedAt: null
          };
          var nextLedger = [tx].concat(state.ledger || []).slice(0, 500);
          await saveLedger(nextLedger);
          state.currentTx = tx;

          var paySec = document.getElementById('don-payment-section');
          var statusSec = document.getElementById('don-status-section');
          if (statusSec) statusSec.classList.add('don-hidden');
          if (paySec) {
            paySec.classList.remove('don-hidden');
            refreshPaymentSectionUI();
            paySec.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } catch (e) {
          if (err) { err.textContent = e.message || 'Unable to start payment.'; err.style.display = 'block'; }
        } finally {
          contBtn.disabled = false;
        }
      });
    }

    // Copy UPI ID & Payment Details
    var copyUpiBtn = document.getElementById('btn-copy-upi');
    if (copyUpiBtn) {
      copyUpiBtn.addEventListener('click', function () {
        navigator.clipboard?.writeText(state.settings.upiId || '9839780675@fam');
        copyUpiBtn.textContent = '✓ Copied UPI ID';
        setTimeout(function () { copyUpiBtn.textContent = '📋 Copy UPI ID'; }, 2000);
      });
    }

    var copyDetailsBtn = document.getElementById('btn-copy-details');
    if (copyDetailsBtn) {
      copyDetailsBtn.addEventListener('click', function () {
        if (!state.currentTx) return;
        var uri = buildUpiUri(state.currentTx.amount, state.currentTx.txRef);
        navigator.clipboard?.writeText(uri);
        copyDetailsBtn.textContent = '✓ Copied Link';
        setTimeout(function () { copyDetailsBtn.textContent = '🔗 Copy Payment Link'; }, 2000);
      });
    }

    var copyTxBtn = document.getElementById('btn-copy-txid');
    if (copyTxBtn) {
      copyTxBtn.addEventListener('click', function () {
        if (!state.currentTx) return;
        navigator.clipboard?.writeText(state.currentTx.txRef);
        copyTxBtn.textContent = '✓ Copied ID';
        setTimeout(function () { copyTxBtn.textContent = '🆔 Copy Transaction ID'; }, 2000);
      });
    }

    var completedBtn = document.getElementById('btn-completed-payment');
    if (completedBtn) {
      completedBtn.addEventListener('click', function () {
        var box = document.getElementById('don-utr-box');
        if (box) {
          box.classList.remove('don-hidden');
          box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    }

    var changeBtn = document.getElementById('btn-change-amount');
    if (changeBtn) {
      changeBtn.addEventListener('click', function () {
        document.getElementById('don-payment-section')?.classList.add('don-hidden');
        document.getElementById('donate-box')?.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Submit UTR
    var submitUtrBtn = document.getElementById('btn-submit-utr');
    if (submitUtrBtn) {
      submitUtrBtn.addEventListener('click', async function () {
        if (!state.currentTx) return;
        var utrVal = (document.getElementById('don-utr-input')?.value || '').trim().toUpperCase();
        var utrErr = document.getElementById('don-utr-error');
        if (!utrVal || utrVal.length < 8 || !/^[A-Z0-9_-]{8,40}$/.test(utrVal)) {
          if (utrErr) { utrErr.textContent = 'Please enter a valid UTR / Transaction Reference (at least 8 alphanumeric characters).'; utrErr.style.display = 'block'; }
          return;
        }
        if (utrErr) utrErr.style.display = 'none';

        submitUtrBtn.disabled = true;
        try {
          await fetchLedgerAndSettings();
          var dup = (state.ledger || []).find(function (x) {
            return x.utr && x.utr.toUpperCase() === utrVal && x.txRef !== state.currentTx.txRef;
          });
          if (dup) {
            if (utrErr) { utrErr.textContent = 'This UTR / reference number has already been submitted.'; utrErr.style.display = 'block'; }
            return;
          }
          var file = document.getElementById('don-screenshot-input')?.files?.[0];
          var shot = await readFileAsDataUrl(file);

          var updated = (state.ledger || []).map(function (x) {
            if (x.txRef === state.currentTx.txRef) {
              x.utr = utrVal;
              x.screenshot = shot;
              x.status = 'Pending Verification';
              x.submittedAt = new Date().toISOString();
              state.currentTx = x;
            }
            return x;
          });
          await saveLedger(updated);
          showStatusScreen(state.currentTx);
        } catch (e) {
          if (utrErr) { utrErr.textContent = e.message || 'Submission failed.'; utrErr.style.display = 'block'; }
        } finally {
          submitUtrBtn.disabled = false;
        }
      });
    }

    // Refresh Status & Donate Again
    var refreshBtn = document.getElementById('btn-refresh-tx-status');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async function () {
        if (!state.currentTx) return;
        await fetchLedgerAndSettings();
        var found = (state.ledger || []).find(function (x) { return x.txRef === state.currentTx.txRef; });
        if (found) {
          state.currentTx = found;
          showStatusScreen(found);
        }
      });
    }

    var againBtn = document.getElementById('btn-donate-again');
    if (againBtn) {
      againBtn.addEventListener('click', function () {
        state.currentTx = null;
        document.getElementById('don-status-section')?.classList.add('don-hidden');
        document.getElementById('don-utr-box')?.classList.add('don-hidden');
        if (document.getElementById('don-utr-input')) document.getElementById('don-utr-input').value = '';
        document.getElementById('donate-box')?.scrollIntoView({ behavior: 'smooth' });
      });
    }

    // Razorpay Instant Auto-Verify Donation
    var rzpDonateBtn = document.getElementById('btn-razorpay-donate');
    if (rzpDonateBtn) {
      rzpDonateBtn.addEventListener('click', async function () {
        if (!window.Razorpay) {
          alert('Razorpay SDK is still loading. Please try again.');
          return;
        }
        var v = validateDonationAmount(state.amount);
        if (!v.ok) { alert(v.error); return; }

        var origText = rzpDonateBtn.textContent;
        rzpDonateBtn.disabled = true;
        rzpDonateBtn.textContent = 'Creating Order...';

        try {
          var fnBase = SUPABASE_URL + '/functions/v1';
          var orderRes = await fetch(fnBase + '/razorpay-create-order', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              apikey: SUPABASE_KEY,
              Authorization: 'Bearer ' + SUPABASE_KEY
            },
            body: JSON.stringify({
              purpose: 'donation',
              amount: v.amount,
              user_email: state.donorEmail || ''
            })
          });
          var order = await orderRes.json();
          if (!orderRes.ok || !order.order_id) {
            throw new Error(order.error || 'Could not create Razorpay order');
          }

          var rzp = new window.Razorpay({
            key: order.key_id,
            amount: order.amount_paise,
            currency: order.currency || 'INR',
            name: 'Support HarshGuruJi',
            description: 'Contribution of ₹' + v.amount,
            order_id: order.order_id,
            prefill: {
              name: state.isAnonymous ? 'Anonymous' : (state.donorName || undefined),
              email: state.donorEmail || undefined,
              contact: state.donorPhone || undefined
            },
            theme: { color: '#775BFF' },
            handler: async function (response) {
              try {
                var vRes = await fetch(fnBase + '/razorpay-verify-payment', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    apikey: SUPABASE_KEY,
                    Authorization: 'Bearer ' + SUPABASE_KEY
                  },
                  body: JSON.stringify({
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    donor: {
                      name: state.donorName,
                      email: state.donorEmail,
                      phone: state.donorPhone,
                      message: state.message,
                      is_anonymous: state.isAnonymous
                    }
                  })
                });
                var vData = await vRes.json();
                if (vRes.ok && vData.verified) {
                  await fetchLedgerAndSettings();
                  document.getElementById('don-payment-section')?.classList.add('don-hidden');
                  document.getElementById('don-status-section')?.classList.add('don-hidden');
                  document.getElementById('don-success-section')?.classList.remove('don-hidden');
                  var sAmt = document.getElementById('suc-amount');
                  var sRef = document.getElementById('suc-ref');
                  var sDt = document.getElementById('suc-date');
                  if (sAmt) sAmt.textContent = '₹' + Number(v.amount).toLocaleString('en-IN');
                  if (sRef) sRef.textContent = response.razorpay_payment_id;
                  if (sDt) sDt.textContent = new Date().toLocaleString();
                } else {
                  alert(vData.error || 'Payment verification pending.');
                }
              } catch (err) {
                alert('Verification error: ' + err.message);
              }
            },
            modal: {
              ondismiss: function () {
                rzpDonateBtn.disabled = false;
                rzpDonateBtn.textContent = origText;
              }
            }
          });
          rzp.open();
        } catch (err) {
          alert(err.message || 'Razorpay checkout failed.');
          rzpDonateBtn.disabled = false;
          rzpDonateBtn.textContent = origText;
        }
      });
    }

    // Lookup by Transaction Reference
    var lookupBtn = document.getElementById('btn-lookup-tx');
    if (lookupBtn) {
      lookupBtn.addEventListener('click', async function () {
        var q = (document.getElementById('lookup-tx-input')?.value || '').trim();
        var resEl = document.getElementById('lookup-tx-result');
        if (!q || !resEl) return;
        await fetchLedgerAndSettings();
        var found = (state.ledger || []).find(function (x) { return x.txRef.toLowerCase() === q.toLowerCase(); });
        if (!found) {
          resEl.innerHTML = '<span style="color:var(--danger);">No donation record found for that reference.</span>';
        } else {
          resEl.innerHTML = '<div style="padding:10px 14px;border-radius:12px;background:var(--bg-secondary);border:1px solid var(--border);">' +
            '<strong>' + escHtml(found.txRef) + '</strong> &bull; ₹' + Number(found.amount).toLocaleString('en-IN') +
            ' &bull; Status: <strong style="color:var(--accent-secondary);">' + escHtml(found.status) + '</strong></div>';
        }
      });
    }

    fetchLedgerAndSettings().then(function () {
      try {
        var txParam = new URLSearchParams(window.location.search).get('tx');
        if (txParam) {
          var lInput = document.getElementById('lookup-tx-input');
          if (lInput) lInput.value = txParam;
          document.getElementById('btn-lookup-tx')?.click();
        }
      } catch (e) {}
    });
  });
})();
