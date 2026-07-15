// api/submit-form.js — Redesign Dental Secure Submission Backend
// Verifies CAPTCHA and inserts directly into Supabase.

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  }

  try {
    const body = req.body;
    const captchaToken = body['cf-turnstile-response'] || body['captchaToken'];
    const name = (body.name || '').trim();
    const phone = (body.phone || '').trim();

    if (!name || !phone) {
      return res.status(400).json({ success: false, error: 'Name and phone number are required.' });
    }

    if (!captchaToken) {
      return res.status(400).json({ success: false, error: 'CAPTCHA verification is required.' });
    }

    // 1. Verify CAPTCHA Token with Cloudflare Turnstile
    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY || '1x0000000000000000000000000000000UN'; // Always passes in test key mode
    const verifyIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress;

    const cfResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        secret: turnstileSecret,
        response: captchaToken,
        remoteip: verifyIp,
      }),
    });

    const cfResult = await cfResponse.json();

    if (!cfResult.success) {
      console.warn('CAPTCHA verification failed:', cfResult['error-codes']);
      return res.status(400).json({
        success: false,
        error: 'CAPTCHA validation failed. Please try again.',
      });
    }

    // 2. Prepare payload for Supabase
    const supabaseUrl = process.env.SUPABASE_URL || 'https://yuscpiwmmcbajvdslxzr.supabase.co';
    const supabaseAnonKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl1c2NwaXdtbWNiYWp2ZHNseHpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE5MzYwMzYsImV4cCI6MjA5NzUxMjAzNn0.ruYM81IB08w7N5ZDfiu9fjzuZzcl0jloHxU4xF5pwHc';

    const service = body.service || 'General Consultation';
    const date = body.date || '';
    const time = body.time || '';
    const notes = body.notes || body.message || '';

    const entry = {
      name: name,
      phone: phone,
      email: body.email || '',
      service: service,
      date: date,
      time: time,
      notes: notes,
      status: 'pending',
    };

    // 3. Post directly to Supabase via PostgREST REST API
    const sbResponse = await fetch(`${supabaseUrl}/rest/v1/appointments`, {
      method: 'POST',
      headers: {
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=representation',
      },
      body: JSON.stringify([entry]),
    });

    if (!sbResponse.ok) {
      const errorMsg = await sbResponse.text();
      console.error('Supabase DB Insert Error:', errorMsg);
      throw new Error(`Database error: ${sbResponse.statusText}`);
    }

    const data = await sbResponse.json();
    return res.status(200).json({ success: true, data: data[0] });

  } catch (error) {
    console.error('Submit form error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error. Please try again.' });
  }
}
