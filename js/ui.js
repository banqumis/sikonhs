/* ui.js — SiKonHS · helper tampilan (tanpa pustaka tambahan) */
(function () {
  'use strict';
  var U = window.UI = {};

  /* ---------- dasar ---------- */
  U.esc = function (s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
  U.ic = function (n, cls) { return '<svg class="ic ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  U.debounce = function (fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; };
  U.mobile = function () { return window.matchMedia('(max-width: 767px)').matches; };

  /* ---------- peran ---------- */
  U.ROLE = { super_user: ['Admin', 'pill-info'], bea_cukai: ['Bea Cukai Halim', 'pill-info'], trakindo: ['PT Trakindo Utama', 'pill-warn'], guest: ['Tamu (read only)', 'pill-gray'] };
  U.badgePeran = function (r) { var x = U.ROLE[r] || [r, 'pill-gray']; return '<span class="' + x[1] + '">' + U.esc(x[0]) + '</span>'; };
  U.BATAS_UBAH_TR = 3;
  /** Trakindo tidak dapat mengubah konfirmasi lebih dari 3 hari setelah Tgl Konfirmasi (BC & admin bebas). */
  U.terkunciTr = function (r, role) { if (role !== 'trakindo' || !r.Tgl_konfirmasi) return false; var h = U.hitungHari(r.Tgl_konfirmasi, ''); return h.n !== null && h.n > U.BATAS_UBAH_TR; };
  U.terkunciJawab = function (r, role) { if (role !== 'trakindo' || !r.isi_jawaban || !r.Tgl_jawaban) return false; var h = U.hitungHari(r.Tgl_jawaban, ''); return h.n !== null && h.n > U.BATAS_UBAH_TR; };
  U.can = { bc: function (r) { return r === 'bea_cukai' || r === 'super_user'; }, tr: function (r) { return r === 'trakindo' || r === 'super_user'; } };

  /* ---------- tanggal & Hari Berjalan (kalender WIB) ---------- */
  U.hariIniWib = function () { return new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); };
  function utcHari(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; }
  /** { n: angka|null, telat: bool, selesai: bool } — selisih tanggal kalender WIB; hari yang sama = 0 */
  U.hitungHari = function (mulai, akhir) {
    var a = utcHari(mulai); if (isNaN(a)) return { n: null, telat: false, selesai: !!akhir };
    var b = akhir ? utcHari(akhir) : utcHari(U.hariIniWib());
    if (isNaN(b)) return { n: null, telat: false, selesai: true };
    var n = Math.round((b - a) / 86400000);
    return { n: n, telat: !akhir && n > 10, selesai: !!akhir };
  };
  U.hariHtml = function (mulai, akhir, opsi) {
    var h = U.hitungHari(mulai, akhir), cls = 'hari' + (h.telat ? ' hari-telat hari-kedip' : '');
    if (h.n === null) return '<span class="text-slate-400 font-semibold" title="Tanggal tidak valid">-</span>';
    return '<span class="whitespace-nowrap"><span class="' + cls + '">' + h.n + '</span> <span class="text-xs font-semibold ' + (h.telat ? 'text-overdue' : 'text-slate-500') + '">hari</span></span>';
  };
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  U.tglPendek = function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? +m[3] + ' ' + BLN[+m[2] - 1] + ' ' + m[1] : (s || '-'); };
  U.tglIso = function (s) { return /^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(0, 10) : (s || '-'); };

  /* ---------- platform tautan (ikon & warna dipilih otomatis dari alamat) ---------- */
  var PLAT = [
    [/(^|\.)instagram\.com$/, 'Instagram', 'instagram', 'bg-gradient-to-br from-fuchsia-600 via-rose-500 to-amber-400 text-white'],
    [/(^|\.)tiktok\.com$/, 'TikTok', 'music', 'bg-slate-900 text-white'],
    [/(^|\.)(facebook\.com|fb\.com|fb\.watch)$/, 'Facebook', 'facebook', 'bg-[#1877F2] text-white'],
    [/(^|\.)(x\.com|twitter\.com)$/, 'X (Twitter)', 'twitter', 'bg-slate-900 text-white'],
    [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube', 'youtube', 'bg-red-600 text-white'],
    [/(^|\.)linkedin\.com$/, 'LinkedIn', 'linkedin', 'bg-[#0A66C2] text-white'],
    [/(^|\.)(wa\.me|whatsapp\.com)$/, 'WhatsApp', 'message-circle', 'bg-emerald-600 text-white'],
    [/(^|\.)(t\.me|telegram\.me)$/, 'Telegram', 'send', 'bg-sky-500 text-white'],
    [/(^|\.)(drive\.google\.com|docs\.google\.com)$/, 'Google Drive / Docs', 'file-text', 'bg-amber-500 text-white']
  ];
  U.platform = function (url) {
    var host = ''; try { host = new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { }
    for (var i = 0; i < PLAT.length; i++) if (PLAT[i][0].test(host)) return { nama: PLAT[i][1], ikon: PLAT[i][2], kelas: PLAT[i][3], host: host };
    return { nama: 'Tautan', ikon: 'globe', kelas: 'bg-slate-700 text-white', host: host || url };
  };

  /* ---------- tautan & media ---------- */
  var RE_URL = /https?:\/\/[^\s<>"']+/gi;
  function potong(u) { var t = ''; while (/[.,;:!?)\]]$/.test(u)) { t = u.slice(-1) + t; u = u.slice(0, -1); } return [u, t]; }
  U.ytId = function (u) { var m = /^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(u || ''); return m ? m[1] : ''; };
  function driveId(u) { var m = /drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=|thumbnail\?(?:[^#]*&)?id=)([\w-]{10,})/i.exec(u); return m ? m[1] : ''; }
  U.jenisUrl = function (u) {
    if (U.ytId(u)) return 'yt';
    if (/\.(jpe?g|png|gif|webp|avif)(\?[^#]*)?(#.*)?$/i.test(u) || /lh3\.googleusercontent\.com\//i.test(u) || driveId(u)) return 'img';
    return 'link';
  };
  U.srcFoto = function (u) { var id = driveId(u); return id && !/thumbnail\?/i.test(u) ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w1000' : u; };
  U.ytThumb = function (id, judul) {
    return '<button type="button" class="yt w-full" data-aksi="putar-yt" data-yt="' + U.esc(id) + '" aria-label="Putar video ' + U.esc(judul || '') + '"><img loading="lazy" decoding="async" alt="" src="https://i.ytimg.com/vi/' + U.esc(id) + '/hqdefault.jpg"><span class="play"><span>' + U.ic('play', 'ic-lg') + '</span></span></button>';
  };
  /** Teks aman + tautan http(s) yang bisa diklik (Lain2, SPTNP). */
  U.linkify = function (t) {
    t = String(t === null || t === undefined ? '' : t); var out = '', last = 0, m;
    RE_URL.lastIndex = 0;
    while ((m = RE_URL.exec(t))) { var p = potong(m[0]); out += U.esc(t.slice(last, m.index)) + '<a class="text-brand underline break-all" target="_blank" rel="noopener noreferrer" href="' + U.esc(p[0]) + '">' + U.esc(p[0].length > 38 ? p[0].slice(0, 36) + '…' : p[0]) + '</a>' + U.esc(p[1]); last = m.index + m[0].length; }
    return out + U.esc(t.slice(last));
  };
  /** Teks + lampiran (video → pratinjau, foto → gambar kecil, lain → tautan). Hanya http/https. */
  U.mediaHtml = function (t) {
    t = String(t === null || t === undefined ? '' : t); var teks = '', last = 0, m, media = '';
    RE_URL.lastIndex = 0;
    while ((m = RE_URL.exec(t))) {
      var p = potong(m[0]), u = p[0], j = U.jenisUrl(u); teks += U.esc(t.slice(last, m.index)); last = m.index + m[0].length;
      if (j === 'yt') media += '<div class="w-full sm:w-64">' + U.ytThumb(U.ytId(u)) + '</div>';
      else if (j === 'img') media += '<button type="button" data-aksi="foto" data-src="' + U.esc(U.srcFoto(u)) + '" class="block w-28 h-28 sm:w-32 sm:h-32 rounded-lg overflow-hidden border border-subtle bg-slate-100"><img loading="lazy" decoding="async" alt="Lampiran foto" class="w-full h-full object-cover" src="' + U.esc(U.srcFoto(u)) + '"></button>';
      else teks += '<a class="text-brand underline break-all" target="_blank" rel="noopener noreferrer" href="' + U.esc(u) + '">' + U.esc(u) + '</a>';
      teks += U.esc(p[1]);
    }
    teks += U.esc(t.slice(last));
    return '<div class="whitespace-pre-wrap break-words leading-relaxed">' + teks.trim() + '</div>' + (media ? '<div class="flex flex-wrap gap-3 mt-3">' + media + '</div>' : '');
  };
  U.putarYt = function (btn) {
    var id = btn.getAttribute('data-yt'), wrap = document.createElement('div'), f = document.createElement('iframe');
    wrap.className = 'yt w-full'; f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = 'Video YouTube'; wrap.appendChild(f); btn.replaceWith(wrap);
  };
  U.lightbox = function (src) {
    var d = document.createElement('div'); d.className = 'fixed inset-0 z-[60] bg-black/85 flex items-center justify-center p-4'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Foto diperbesar');
    d.innerHTML = '<button type="button" class="absolute top-3 right-3 btn bg-white/90 text-slate-900" aria-label="Tutup">' + U.ic('x') + ' Tutup</button><img alt="Foto diperbesar" class="max-w-full max-h-full object-contain rounded-lg">';
    d.querySelector('img').src = src;
    var tutup = function () { d.remove(); document.removeEventListener('keydown', esc); }, esc = function (e) { if (e.key === 'Escape') tutup(); };
    d.addEventListener('click', tutup); document.addEventListener('keydown', esc); document.body.appendChild(d);
  };

  /* ---------- toast ---------- */
  var tt;
  U.toast = function (pesan, jenis) {
    var r = U.$('#toastRoot'); if (!r) return;
    var warna = jenis === 'err' ? 'bg-red-700' : jenis === 'ok' ? 'bg-emerald-700' : 'bg-slate-800';
    r.innerHTML = '<div role="status" class="' + warna + ' text-white text-sm font-semibold rounded-lg px-4 py-3 shadow-lg max-w-[92vw] flex items-center gap-2">' + U.ic(jenis === 'err' ? 'circle-alert' : jenis === 'ok' ? 'circle-check' : 'info') + '<span>' + U.esc(pesan) + '</span></div>';
    clearTimeout(tt); tt = setTimeout(function () { r.innerHTML = ''; }, jenis === 'err' ? 5000 : 2800);
  };

  /* ---------- modal / bottom-sheet ---------- */
  var kembaliFokus = null;
  U.tutupModal = function () { var r = U.$('#modalRoot'); r.innerHTML = ''; document.body.style.overflow = ''; if (kembaliFokus && kembaliFokus.focus) { try { kembaliFokus.focus(); } catch (e) { } } };
  /** opsi: judul, isi (html), simpan (label), onSubmit(form) → Promise (tutup bila sukses), tanpaSimpan */
  U.modal = function (o) {
    kembaliFokus = document.activeElement; var r = U.$('#modalRoot');
    r.innerHTML = '<div class="sheet-wrap" data-aksi="modal-latar"><form class="sheet" novalidate role="dialog" aria-modal="true" aria-label="' + U.esc(o.judul) + '">' +
      '<div class="flex items-center justify-between gap-3 px-4 md:px-6 py-3 border-b border-subtle"><h2 class="text-lg font-bold text-slate-900">' + U.esc(o.judul) + '</h2><button type="button" class="btn btn-secondary !px-2" data-aksi="modal-tutup" aria-label="Tutup">' + U.ic('x') + '</button></div>' +
      '<div class="flex-1 overflow-y-auto px-4 md:px-6 py-4 space-y-4">' + o.isi + '<p class="text-sm text-red-700 font-semibold hidden" data-galat role="alert"></p></div>' +
      '<div class="sheet-foot flex gap-3 px-4 md:px-6 pt-3 border-t border-subtle bg-white shadow-sheet md:shadow-none"><button type="button" class="btn btn-secondary flex-1 md:flex-none" data-aksi="modal-tutup">' + (o.tanpaSimpan ? 'Tutup' : 'Batal') + '</button>' +
      (o.tanpaSimpan ? '' : '<button type="submit" class="btn btn-primary flex-1 md:flex-none md:min-w-[140px]" data-simpan>' + U.esc(o.simpan || 'Simpan') + '</button>') + '</div></form></div>';
    document.body.style.overflow = 'hidden';
    var f = U.$('#modalRoot form'), galat = U.$('[data-galat]', f), tb = U.$('[data-simpan]', f);
    var fokus = U.$('input:not([disabled]):not([type=hidden]), textarea, select', f); if (fokus && !U.mobile()) fokus.focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault(); if (!o.onSubmit || tb.disabled) return;
      galat.classList.add('hidden'); tb.disabled = true; var lama = tb.innerHTML; tb.innerHTML = U.ic('loader-circle', 'animate-spin') + ' Menyimpan…';
      new Promise(function (res) { res(o.onSubmit(f)); }).then(function (ok) { if (ok !== false) U.tutupModal(); else { tb.disabled = false; tb.innerHTML = lama; } }, function (er) {
        tb.disabled = false; tb.innerHTML = lama; galat.textContent = er && er.message ? er.message : 'Gagal menyimpan.'; galat.classList.remove('hidden'); galat.scrollIntoView({ block: 'nearest' });
      });
    });
    return f;
  };
  U.konfirmasi = function (pesan, label, bahaya) {
    return new Promise(function (ok) {
      kembaliFokus = document.activeElement; var r = U.$('#modalRoot');
      r.innerHTML = '<div class="sheet-wrap !items-center p-4"><div class="bg-white rounded-login shadow-xl w-full max-w-sm p-5 space-y-4" role="alertdialog" aria-modal="true"><p class="text-slate-800 font-medium">' + U.esc(pesan) + '</p><div class="flex gap-3 justify-end"><button type="button" class="btn btn-secondary flex-1" data-x="0">Batal</button><button type="button" class="' + (bahaya ? 'btn bg-red-600 text-white hover:bg-red-700' : 'btn-primary') + ' flex-1" data-x="1">' + U.esc(label || 'Ya') + '</button></div></div></div>';
      r.onclick = function (e) { var b = e.target.closest('[data-x]'); if (!b && e.target.closest('[role=alertdialog]')) return; r.onclick = null; U.tutupModal(); ok(!!b && b.getAttribute('data-x') === '1'); };
    });
  };

  /* ---------- kompres foto di browser (≤ 1 MB) ---------- */
  U.kompresFoto = function (file) {
    return new Promise(function (ok, gagal) {
      if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && !/\.(jpe?g|png|webp|heic)$/i.test(file.name)) return gagal(new Error('Pilih berkas foto (JPG, PNG, atau WebP).'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var maks = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, maks / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
        var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
        var q = 0.85, tryIt = function () {
          c.toBlob(function (b) {
            if (!b) return gagal(new Error('Gagal memproses foto.'));
            if (b.size > 1024 * 1024 && q > 0.4) { q -= 0.1; return tryIt(); }
            if (b.size > 1.5 * 1024 * 1024) return gagal(new Error('Foto terlalu besar setelah dikompres. Pilih foto lain.'));
            var fr = new FileReader(); fr.onload = function () { ok({ mime: 'image/jpeg', base64: String(fr.result).split(',')[1], ukuran: b.size }); }; fr.onerror = function () { gagal(new Error('Gagal membaca foto.')); }; fr.readAsDataURL(b);
          }, 'image/jpeg', q);
        }; tryIt();
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Foto tidak dapat dibuka. Gunakan format JPG, PNG, atau WebP.')); };
      img.src = url;
    });
  };

  /* ---------- logo ---------- */
  U.logos = function (ukuran) {
    return '<div class="logos logos-' + ukuran + '"><img class="l1" src="assets/logo_bc.png?v=2" alt="Logo Bea Cukai" decoding="async"><img class="l2" src="assets/logo_hlp.jpg" alt="Logo HLP Jakarta City Airport" decoding="async"><img class="l3" src="assets/logo_trakindo.jpg" alt="Logo Trakindo CAT" decoding="async"></div>';
  };
})();
