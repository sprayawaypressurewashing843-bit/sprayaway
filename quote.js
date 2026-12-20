// Saves quote requests (and photos) to Supabase. If Supabase isn't set up yet,
// the form keeps working the old way (opens the customer's email app).
const C = window.SA_CONFIG || {};
const $ = id => document.getElementById(id);

if (C.supabaseUrl && C.supabaseAnonKey) {
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/+esm');
    const sb = createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: false } });
    window.SA_send = true;
    $('qPhotoWrap').hidden = false;
    $('qMsg').textContent = 'Sends straight to me. No email app needed.';

    let files = [];
    $('qPhotos').addEventListener('change', e => {
      files = [...e.target.files].filter(f => f.type.startsWith('image/')).slice(0, 4);
      $('qThumbs').innerHTML = '';
      files.forEach(f => { const i = document.createElement('img'); i.alt = ''; i.src = URL.createObjectURL(f); $('qThumbs').append(i); });
    });

    // Shrink photos to about 1600px so uploads are quick on mobile data
    const shrink = f => new Promise((res, rej) => {
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => {
        const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(b => b ? res(b) : rej(new Error('photo')), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('photo')); };
      img.src = url;
    });

    const msg = (t, cls = '') => { $('qMsg').className = 'note ' + cls; $('qMsg').textContent = t; };

    $('qf').addEventListener('submit', async e => {
      e.preventDefault();
      if (!window.SA_send) return; // email fallback handles it
      const v = id => $(id).value.trim();
      if (v('qWeb')) { msg('Thanks! Your request was sent.', 'ok'); return; } // bot trap
      if (!v('qName')) { msg('Please add your name.', 'err'); $('qName').focus(); return; }
      if (!v('qPhone') && !v('qEmail')) { msg('Please add a phone number or email so I can reach you.', 'err'); $('qPhone').focus(); return; }
      $('qBtn').disabled = true;
      try {
        const month = new Date().toISOString().slice(0, 7);
        const photos = [];
        for (const [i, f] of files.entries()) {
          msg(`Uploading photo ${i + 1} of ${files.length}…`);
          const blob = await shrink(f);
          const path = `${month}/${crypto.randomUUID()}.jpg`;
          const { error } = await sb.storage.from('quote-photos').upload(path, blob, { contentType: 'image/jpeg' });
          if (!error) photos.push(path);
        }
        msg('Sending…');
        const { error } = await sb.from('leads').insert({
          name: v('qName'), phone: v('qPhone') || null, email: v('qEmail') || null, address: v('qAddr') || null,
          town: v('qTown'), home: v('qHome'), service: v('qSvc'), notes: v('qNotes') || null, photos
        });
        if (error) throw error;
        const first = v('qName').split(' ')[0];
        $('qf').reset(); files = []; $('qThumbs').innerHTML = '';
        msg(`Got it, ${first}! I'll reach out soon. Need it faster? Text (843) 964-5051.`, 'ok');
      } catch (err) {
        msg('That didn\'t go through, so I\'m opening your email app with everything filled in instead.', 'err');
        window.SA_mailto();
      } finally { $('qBtn').disabled = false; }
    }, true);
  } catch (e) { /* library failed to load: email fallback stays active */ }
}
