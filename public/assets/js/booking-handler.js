/**
 * booking-handler.js — Redesign Dentals
 * Handles all appointment booking & callback forms.
 * Saves instantly to Supabase so admin panel shows them in real-time.
 */

(function () {
  'use strict';

  // ── SUPABASE CONFIG ──────────────────────────────────────────────────────
  const SUPABASE_URL      = 'https://yuscpiwmmcbajvdslxzr.supabase.co';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1c2NwaXdtbWNiYWp2ZHNseHpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE5MzYwMzYsImV4cCI6MjA5NzUxMjAzNn0.ruYM81IB08w7N5ZDfiu9fjzuZzcl0jloHxU4xF5pwHc';

  function getDb() {
    if (window._supabase) return window._supabase;
    if (typeof supabase !== 'undefined') {
      window._supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      return window._supabase;
    }
    return null;
  }

  // ── SAVE TO SUPABASE ──────────────────────────────────────────────────────
  async function saveToSupabase(data) {
    const db = getDb();
    if (!db) {
      console.warn('Supabase not available — saving to localStorage only.');
      return false;
    }
    const { error } = await db.from('appointments').insert([data]);
    if (error) {
      console.error('Supabase insert error:', error.message);
      return false;
    }
    return true;
  }

  // ── SAVE TO LOCALSTORAGE (backup) ─────────────────────────────────────────
  function saveToLocal(data) {
    try {
      const key = 'lumora_appointments';
      const existing = JSON.parse(localStorage.getItem(key) || '[]');
      existing.unshift(data);
      localStorage.setItem(key, JSON.stringify(existing));
      // Also keep the legacy key in sync
      localStorage.setItem('redesign_appointments', JSON.stringify(existing));
    } catch (e) {
      console.warn('localStorage save failed:', e);
    }
  }

  // ── SHOW SUCCESS / ERROR BANNER ───────────────────────────────────────────
  function showBanner(form, success, message) {
    // Remove any existing banner
    const existing = form.querySelector('.booking-banner');
    if (existing) existing.remove();

    const banner = document.createElement('div');
    banner.className = 'booking-banner';
    banner.style.cssText = `
      margin-top: 12px;
      padding: 12px 16px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      text-align: center;
      background: ${success ? 'rgba(76,175,128,0.15)' : 'rgba(224,85,85,0.15)'};
      color: ${success ? '#4caf80' : '#e05555'};
      border: 1px solid ${success ? 'rgba(76,175,128,0.4)' : 'rgba(224,85,85,0.4)'};
    `;
    banner.textContent = message;
    form.appendChild(banner);

    if (success) {
      setTimeout(() => banner.remove(), 5000);
    }
  }

  // ── BOOKING MODAL (triggered by "Get Appointment" buttons) ────────────────
  window.openBookingModal = function () {
    let modal = document.getElementById('rd-booking-modal');
    if (!modal) {
      modal = buildBookingModal();
      document.body.appendChild(modal);
    }
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    
    // Animate open
    setTimeout(() => { 
      modal.querySelector('.bm-card').style.opacity = '1'; 
      modal.querySelector('.bm-card').style.transform = 'translateY(0)'; 
    }, 10);

    // Initialize/Render Turnstile widget dynamically
    setTimeout(() => {
      const tsContainer = document.getElementById('modal-turnstile');
      if (tsContainer && typeof turnstile !== 'undefined' && !tsContainer.querySelector('iframe')) {
        turnstile.render('#modal-turnstile', {
          sitekey: '1x00000000000000000000AA',
          theme: 'dark'
        });
      }
    }, 50);
  };

  function buildBookingModal() {
    const modal = document.createElement('div');
    modal.id = 'rd-booking-modal';
    modal.style.cssText = `
      position:fixed; inset:0; z-index:999999;
      background:rgba(1,31,35,0.92);
      display:flex; align-items:center; justify-content:center;
      padding:20px;
    `;
    modal.innerHTML = `
      <div class="bm-card" style="
        background:#0d2124; border:1px solid rgba(36,163,177,0.25);
        border-radius:20px; padding:40px; max-width:500px; width:100%;
        position:relative;
        opacity:0; transform:translateY(20px);
        transition:opacity 0.3s ease, transform 0.3s ease;
        font-family:'Sora',system-ui,sans-serif;
      ">
        <button id="bm-close" class="bm-close" style="
          position:absolute; top:16px; right:18px;
          background:none; border:none; color:#fff; font-size:26px;
          cursor:pointer; line-height:1;
        ">&times;</button>

        <div style="margin-bottom:24px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#24a3b1;margin-bottom:8px;">Book a Visit</div>
          <h2 style="font-size:24px;font-weight:700;color:#fff;margin:0;">Schedule Your Appointment</h2>
          <p style="font-size:14px;color:rgba(255,255,255,0.6);margin:6px 0 0;">Fill in the form below — our team confirms within minutes.</p>
        </div>

        <form id="rd-booking-form" novalidate>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.6);margin-bottom:6px;">Full Name *</label>
              <input name="name" type="text" placeholder="Your name" required
                style="width:100%;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-family:inherit;font-size:14px;padding:12px 14px;outline:none;transition:border .2s;">
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.6);margin-bottom:6px;">Phone *</label>
              <input name="phone" type="tel" placeholder="+91 98765 43210" required
                style="width:100%;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-family:inherit;font-size:14px;padding:12px 14px;outline:none;transition:border .2s;">
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.6);margin-bottom:6px;">Email</label>
              <input name="email" type="email" placeholder="hello@example.com"
                style="width:100%;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-family:inherit;font-size:14px;padding:12px 14px;outline:none;transition:border .2s;">
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.6);margin-bottom:6px;">Service</label>
              <select name="service"
                style="width:100%;background:#0d2124;border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-family:inherit;font-size:14px;padding:12px 14px;outline:none;cursor:pointer;">
                <option value="">— Select service —</option>
                <option>Dental Implants</option>
                <option>Root Canal Treatment</option>
                <option>Teeth Whitening</option>
                <option>Braces / Orthodontics</option>
                <option>Cosmetic Dentistry</option>
                <option>Dental Veneers</option>
                <option>Teeth Cleaning</option>
                <option>Pediatric Dentistry</option>
                <option>General Consultation</option>
                <option>Other</option>
              </select>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.6);margin-bottom:6px;">Preferred Date</label>
              <input name="date" type="date"
                style="width:100%;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-family:inherit;font-size:14px;padding:12px 14px;outline:none;transition:border .2s;color-scheme:dark;">
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.6);margin-bottom:6px;">Preferred Time</label>
              <select name="time"
                style="width:100%;background:#0d2124;border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-family:inherit;font-size:14px;padding:12px 14px;outline:none;cursor:pointer;">
                <option value="">— Select time —</option>
                <option>09:00 AM – 10:00 AM</option>
                <option>10:00 AM – 11:00 AM</option>
                <option>11:00 AM – 12:00 PM</option>
                <option>12:00 PM – 01:00 PM</option>
                <option>02:00 PM – 03:00 PM</option>
                <option>03:00 PM – 04:00 PM</option>
                <option>04:00 PM – 05:00 PM</option>
                <option>05:00 PM – 06:00 PM</option>
              </select>
            </div>
          </div>
          <div style="margin-bottom:20px;">
            <label style="display:block;font-size:12px;font-weight:600;color:rgba(255,255,255,0.6);margin-bottom:6px;">Message (optional)</label>
            <textarea name="message" rows="3" placeholder="Tell us about your concern…"
              style="width:100%;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px;color:#fff;font-family:inherit;font-size:14px;padding:12px 14px;outline:none;resize:vertical;transition:border .2s;"></textarea>
          </div>

          <!-- Cloudflare Turnstile CAPTCHA Widget Container -->
          <div id="modal-turnstile" style="margin-bottom: 20px; display: flex; justify-content: center; min-height: 65px;"></div>

          <button type="submit" id="bm-submit" style="
            width:100%; padding:15px 24px;
            background:linear-gradient(135deg,#24a3b1,#1a7a85);
            color:#fff; border:none; border-radius:12px;
            font-family:inherit; font-size:15px; font-weight:700;
            cursor:pointer; transition:opacity .2s, transform .2s;
            display:flex; align-items:center; justify-content:center; gap:10px;
          ">
            <span id="bm-btn-text">Book Appointment</span>
            <span id="bm-spinner" style="display:none">⏳</span>
          </button>
          <div id="bm-msg" style="margin-top:12px;text-align:center;font-size:14px;font-weight:600;display:none;"></div>
        </form>
      </div>
    `;

    // Close handlers
    modal.querySelector('#bm-close').addEventListener('click', closeBookingModal);
    modal.addEventListener('click', function(e) {
      if (e.target === modal) closeBookingModal();
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') closeBookingModal();
    });

    // Form submit
    modal.querySelector('#rd-booking-form').addEventListener('submit', handleBookingSubmit);

    return modal;
  }

  function closeBookingModal() {
    const modal = document.getElementById('rd-booking-modal');
    if (!modal) return;
    const card = modal.querySelector('.bm-card');
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    setTimeout(() => {
      modal.style.display = 'none';
      document.body.style.overflow = '';
      // Reset Turnstile widget inside modal
      if (typeof turnstile !== 'undefined') turnstile.reset('#modal-turnstile');
    }, 300);
  }

  async function handleBookingSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const btn = document.getElementById('bm-submit');
    const btnText = document.getElementById('bm-btn-text');
    const spinner = document.getElementById('bm-spinner');
    const msgEl = document.getElementById('bm-msg');

    const name    = form.name.value.trim();
    const phone   = form.phone.value.trim();
    const email   = (form.email.value || '').trim();
    const service = (form.service.value || '').trim() || 'General Consultation';
    const date    = (form.date.value || '').trim();
    const time    = (form.time.value || '').trim();
    const message = (form.message.value || '').trim();

    // Get Turnstile token
    const turnstileInput = form.querySelector('[name="cf-turnstile-response"]');
    const captchaToken = turnstileInput ? turnstileInput.value : '';

    if (!name || !phone) {
      msgEl.style.display = 'block';
      msgEl.style.color = '#e05555';
      msgEl.textContent = '⚠ Please enter your name and phone number.';
      return;
    }

    if (!captchaToken) {
      msgEl.style.display = 'block';
      msgEl.style.color = '#e05555';
      msgEl.textContent = '⚠ Please verify the CAPTCHA check.';
      return;
    }

    // Loading state
    btn.disabled = true;
    btnText.textContent = 'Booking...';
    spinner.style.display = 'inline';
    msgEl.style.display = 'none';

    try {
      // Send form data and CAPTCHA token to secure Vercel backend
      const response = await fetch('/api/submit-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'booking',
          name,
          phone,
          email,
          service,
          date,
          time,
          notes: message,
          'cf-turnstile-response': captchaToken
        })
      });

      const result = await response.json();

      // Reset loading state
      btn.disabled = false;
      btnText.textContent = 'Book Appointment';
      spinner.style.display = 'none';

      if (result.success) {
        // Save to local storage as backup
        saveToLocal({ 
          name, phone, email, service, date, time, notes: message, status: 'pending',
          id: 'local_' + Date.now(), createdAt: new Date().toISOString() 
        });

        msgEl.style.display = 'block';
        msgEl.style.color = '#4caf80';
        msgEl.textContent = '✅ Appointment booked! We will confirm shortly.';
        setTimeout(() => {
          form.reset();
          msgEl.style.display = 'none';
          closeBookingModal();
        }, 3000);
      } else {
        msgEl.style.display = 'block';
        msgEl.style.color = '#e05555';
        msgEl.textContent = `⚠ ${result.error || 'Verification failed. Please try again.'}`;
        if (typeof turnstile !== 'undefined') turnstile.reset('#modal-turnstile');
      }
    } catch (err) {
      console.error(err);
      btn.disabled = false;
      btnText.textContent = 'Book Appointment';
      spinner.style.display = 'none';
      msgEl.style.display = 'block';
      msgEl.style.color = '#e05555';
      msgEl.textContent = '⚠ Network error. Please try again.';
    }
  }

  // ── CALLBACK FORM (lead form in hero section) ─────────────────────────────
  window.redesignLead = async function (e) {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('button[type="submit"]');
    const name  = (form.name  && form.name.value  || '').trim();
    const phone = (form.phone && form.phone.value || '').trim();

    // Get Turnstile token
    const turnstileInput = form.querySelector('[name="cf-turnstile-response"]');
    const captchaToken = turnstileInput ? turnstileInput.value : '';

    if (!name || !phone) {
      alert('Please enter your name and phone number.');
      return false;
    }

    if (!captchaToken) {
      alert('Please verify the CAPTCHA check.');
      return false;
    }

    // Loading state
    if (btn) btn.disabled = true;

    try {
      const response = await fetch('/api/submit-form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formType: 'lead',
          name,
          phone,
          email: '',
          service: 'Callback Request',
          date: '',
          time: '',
          notes: 'Callback request from website',
          'cf-turnstile-response': captchaToken
        })
      });

      const result = await response.json();

      if (result.success) {
        // Save to local storage as backup
        saveToLocal({ 
          name, phone, email: '', service: 'Callback Request', date: '', time: '',
          notes: 'Callback request from website', status: 'pending',
          id: 'local_' + Date.now(), createdAt: new Date().toISOString() 
        });

        // Show success state
        const card = form.closest('.lead-form_card');
        if (card) {
          const head = card.querySelector('.lead-form_head');
          if (head) head.style.display = 'none';
          const ok = card.querySelector('.lead-form_success');
          if (ok) ok.style.display = 'block';
        }
      } else {
        alert(`⚠ ${result.error || 'Verification failed. Please try again.'}`);
        if (typeof turnstile !== 'undefined') turnstile.reset();
      }
    } catch (err) {
      console.error(err);
      alert('⚠ Network error. Please try again.');
    } finally {
      if (btn) btn.disabled = false;
    }

    return false;
  };

  // ── WIRE UP ALL "Get Appointment" BUTTONS ─────────────────────────────────
  document.addEventListener('DOMContentLoaded', function () {
    // Set minimum date to today for date pickers
    const today = new Date().toISOString().split('T')[0];

    // Watch for modal creation and set min date
    const observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (mutation) {
        mutation.addedNodes.forEach(function (node) {
          if (node.id === 'rd-booking-modal') {
            const dateInput = node.querySelector('input[name="date"]');
            if (dateInput) dateInput.min = today;
          }
        });
      });
    });
    observer.observe(document.body, { childList: true });

    // Wire onclick="window.openBookingModal()" — already handled via inline attr
    // But also handle any buttons with booking-related text
    document.querySelectorAll('a, button').forEach(function (el) {
      const text = (el.textContent || '').trim().toLowerCase();
      const hasOnclick = el.getAttribute('onclick');
      if (!hasOnclick && (text === 'get appointment' || text === 'book appointment' || text === 'book a visit')) {
        el.addEventListener('click', function (ev) {
          ev.preventDefault();
          window.openBookingModal();
        });
      }
    });
  });

})();
