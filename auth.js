// Shared login for the private pages (leads + studio). Owner-only: the database rules
// in supabase/schema.sql refuse everyone else even if they get a login link.
export const C = window.SA_CONFIG || {};
export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function boot(onReady) {
  const gate = $('gate'), app = $('app'), gmsg = $('gmsg');
  if (!C.supabaseUrl || !C.supabaseAnonKey) {
    gmsg.textContent = 'Supabase is not connected yet. Fill in config.js (see SETUP.md).';
    $('gform').hidden = true; return;
  }
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm');
  const sb = createClient(C.supabaseUrl, C.supabaseAnonKey);
  const show = session => {
    const ok = session && (session.user.email || '').toLowerCase() === (C.ownerEmail || '').toLowerCase();
    gate.hidden = !!ok; app.hidden = !ok;
    if (session && !ok) gmsg.textContent = 'This account is not allowed here.';
    if (ok) onReady(sb, session);
  };
  $('gemail').value = C.ownerEmail || '';
  $('gform').addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('gemail').value.trim();
    gmsg.textContent = 'Sending your login link…';
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0], shouldCreateUser: true } });
    gmsg.textContent = error ? 'Could not send the link: ' + error.message : 'Check your email and tap the login link on this device.';
  });
  $('logout')?.addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
  const { data } = await sb.auth.getSession();
  let started = false;
  const once = s => { if (s && !started) { started = true; show(s); } else if (!s) { gate.hidden = false; app.hidden = true; } };
  once(data.session);
  sb.auth.onAuthStateChange((_e, s) => once(s));
}
