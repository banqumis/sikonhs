/* app.js — SiKonHS · kerangka aplikasi, router instan, login Google, halaman publik
 * Halaman tabel & admin ada di js/halaman.js. Semua data lewat Q()/T() (api.js). */
(function () {
  'use strict';
  var U = window.UI, ic = U.ic, esc = U.esc, $ = U.$, $$ = U.$$;
  var Halaman = window.Halaman = {};
  var HST = window.HST = { tabel1: { cari: '', filter: 'semua', tampil: 0 }, tabel2: { tampil: 0 }, pengguna: { cari: '' } };
  var pendingReg = null;                       // { idToken, email, nama } saat Google lolos tapi email belum terdaftar
  var shellAktif = '';

  /* ============================== KERANGKA ============================== */
  var Shell = {
    footer: function (publik) {
      var tahun = new Date().getFullYear();
      return '<footer class="mt-10 ' + (publik ? 'bg-slate-900 text-slate-300' : 'border-t border-subtle bg-white text-slate-600') + '"><div class="max-w-[1400px] mx-auto px-4 md:px-6 py-5 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between text-sm">' +
        '<span>© ' + tahun + ' SiKonHS - Bea Cukai Halim &amp; PT Trakindo Utama</span>' +
        '<span class="flex items-center gap-4">' + (Sesi.token && !publik ? '<a class="font-semibold hover:underline" href="#/pengumuman">Pengumuman</a>' : '') + '<span class="bg-white rounded-lg px-3 py-1.5 inline-block">' + U.logos('foot') + '</span></span></div></footer>';
    },
    publik: function () {
      $('#app').innerHTML = '<div class="min-h-screen flex flex-col"><div id="isi" class="flex-1"></div>' + Shell.footer(true) + '</div>'; shellAktif = 'publik';
    },
    app: function () {
      var me = Sesi.me || {}, menu = (Sesi.bootData && Sesi.bootData.menu) || [];
      var tabs = menu.map(function (m) { return '<a class="tab" data-id="' + m.id + '" href="#/' + m.id + '">' + ic(m.ikon) + esc(m.label) + '</a>'; }).join('');
      var drawer = menu.map(function (m) { return '<a class="flex items-center gap-3 px-4 min-h-[48px] text-slate-100 font-semibold border-b border-slate-700" data-id="' + m.id + '" data-aksi="tutup-menu" href="#/' + m.id + '">' + ic(m.ikon) + esc(m.label) + '</a>'; }).join('');
      $('#app').innerHTML = '<div class="min-h-screen flex flex-col"><header class="bg-slate-900 text-white sticky top-0 z-30" style="padding-top:env(safe-area-inset-top)">' +
        '<div class="max-w-[1400px] mx-auto px-4 md:px-6 py-2.5 sm:py-3 flex items-center gap-4">' +
        '<div class="hidden sm:block bg-white rounded-xl px-4 py-2 shrink-0">' + U.logos('nav') + '</div>' +
        '<div class="min-w-0"><div class="text-xl font-bold leading-tight">SiKonHS</div><div class="text-sm text-slate-300 hidden sm:block">Sistem Konfirmasi HS</div></div>' +
        '<div class="ml-auto flex items-center gap-3"><div class="hidden sm:block text-right leading-tight"><div class="font-semibold">' + esc(me.nama) + '</div><div class="mt-1">' + U.badgePeran(me.role) + '</div></div><span class="sm:hidden">' + U.badgePeran(me.role) + '</span>' +
        '<button type="button" class="hidden sm:inline-flex btn bg-slate-800 text-white hover:bg-slate-700 border border-slate-700" data-aksi="keluar">' + ic('log-out') + 'Keluar</button>' +
        '<button type="button" class="sm:hidden btn bg-slate-800 text-white !px-3 border border-slate-700" data-aksi="menu" aria-label="Buka menu" aria-expanded="false" id="btnMenu">' + ic('menu', 'ic-lg') + '</button></div></div>' +
        '<nav class="hidden sm:block bg-slate-800 border-t border-slate-700"><div class="max-w-[1400px] mx-auto px-4 md:px-6 flex gap-1 overflow-x-auto" aria-label="Menu utama">' + tabs + '</div></nav>' +
        '<div id="drawer" class="sm:hidden hidden bg-slate-800 border-t border-slate-700"><div class="px-4 py-3 text-sm text-slate-300 border-b border-slate-700"><b class="text-white">' + esc(me.nama) + '</b><br>' + esc(me.email) + '</div>' + drawer +
        '<button type="button" class="flex w-full items-center gap-3 px-4 min-h-[48px] text-red-300 font-semibold" data-aksi="keluar">' + ic('log-out') + 'Keluar</button></div></header>' +
        '<div class="sm:hidden bg-white border-b border-subtle px-4 py-2 flex items-center">' + U.logos('mini') + '</div>' +
        '<main id="isi" class="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-6 py-5 md:py-6"></main>' + Shell.footer(false) + '</div>'; shellAktif = 'app';
    },
    tandai: function (id) { $$('[data-id]').forEach(function (a) { a.classList.toggle('tab-on', a.getAttribute('data-id') === id); }); }
  };

  /* ============================== ROUTER ============================== */
  var Router = window.Router = {
    seq: 0, cur: null,
    parse: function () { var h = location.hash.replace(/^#\/?/, ''), p = h.split('?'), q = {}; (p[1] || '').split('&').forEach(function (x) { if (x) { var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } }); return { id: p[0] || '', q: q }; },
    awal: function () { return Sesi.token ? 'tabel1' : 'pengumuman'; },
    tampilkan: function () {
      var r = this.parse(), id = r.id || this.awal(), h = Halaman[id];
      if (!h) { location.replace('#/' + this.awal()); return; }
      if (!h.publik && !Sesi.token) { location.replace('#/pengumuman'); return; }
      if (h.hanyaAdmin && (!Sesi.me || Sesi.me.role !== 'super_user')) { location.replace('#/tabel1'); return; }
      this.cur = { id: id, q: r.q };
      var perluShell = h.publik ? 'publik' : 'app';
      if (shellAktif !== perluShell) { perluShell === 'publik' ? Shell.publik() : Shell.app(); }
      if (!h.publik) Shell.tandai(id);
      var d = $('#drawer'); if (d) d.classList.add('hidden');
      document.title = (h.judul ? h.judul + ' · ' : '') + 'SiKonHS - Sistem Konfirmasi HS';
      window.scrollTo(0, 0); this.render(false);
    },
    render: function (diam) {
      var cur = this.cur; if (!cur) return; var h = Halaman[cur.id], seq = ++this.seq, el = $('#isi'); if (!el) return;
      var ctx = { q: cur.q, seq: seq, el: el, basi: function () { return seq !== Router.seq; } }, selesai = false, skel;
      if (!diam) skel = setTimeout(function () { if (!selesai && !ctx.basi()) el.innerHTML = h.publik ? Halaman._kerangkaPublik() : Halaman._kerangka(); }, 90);
      var simpanGulir = diam ? $$('.tbl-scroll', el).map(function (s) { return [s.scrollTop, s.scrollLeft]; }) : null;
      Promise.resolve().then(function () { return h.render(ctx); }).then(function (html) {
        selesai = true; clearTimeout(skel); if (ctx.basi()) return;
        el.innerHTML = html; el.classList.remove('opacity-60');
        if (simpanGulir) $$('.tbl-scroll', el).forEach(function (s, i) { if (simpanGulir[i]) { s.scrollTop = simpanGulir[i][0]; s.scrollLeft = simpanGulir[i][1]; } });
        if (h.setelah) h.setelah(ctx);
      }, function (er) {
        selesai = true; clearTimeout(skel); if (ctx.basi()) return;
        if (er && er.code === 'AUTH_REQUIRED') return;
        el.innerHTML = '<div class="card p-6 text-center space-y-3 max-w-xl mx-auto mt-8">' + '<div class="text-red-700 font-semibold">' + esc(er && er.message || 'Gagal memuat data.') + '</div><button class="btn-primary" data-aksi="coba-lagi">' + ic('refresh-cw') + 'Coba lagi</button></div>';
      });
    },
    segarkanDiam: U.debounce(function () { Router.render(true); }, 120),
    muatUlang: function () { var el = $('#isi'); if (el) el.classList.add('opacity-60'); this.render(true); }       // isi lama meredup, bukan dikosongkan
  };
  Halaman._kerangka = function () { return '<div class="space-y-4"><div class="card p-5"><div class="skel h-6 w-56 mb-2"></div><div class="skel h-4 w-80"></div></div>' + [1, 2, 3, 4].map(function () { return '<div class="card p-4"><div class="skel h-5 w-2/3 mb-3"></div><div class="skel h-4 w-full mb-2"></div><div class="skel h-4 w-5/6"></div></div>'; }).join('') + '</div>'; };
  Halaman._kerangkaPublik = function () { return '<div class="bg-slate-900 h-56"></div><div class="max-w-5xl mx-auto p-4 space-y-4"><div class="skel h-6 w-64"></div><div class="grid sm:grid-cols-2 gap-4"><div class="skel h-52"></div><div class="skel h-52"></div></div></div>'; };

  /* ============================== AUTENTIKASI GOOGLE ============================== */
  var Auth = window.Auth = {
    clientId: '', gis: null,
    muatGis: function () {
      if (this.gis) return this.gis;
      this.gis = new Promise(function (ok, gagal) {
        if (window.google && google.accounts && google.accounts.id) return ok();
        var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.defer = true;
        s.onload = function () { ok(); }; s.onerror = function () { Auth.gis = null; gagal(new Error('Layanan Google tidak dapat dimuat. Periksa koneksi internet.')); }; document.head.appendChild(s);
      }); return this.gis;
    },
    siap: function () {
      var self = this;
      return Q('getConfig', {}, { ttl: 3600e3 }).then(function (c) {
        self.clientId = c.clientId; if (!c.clientId) throw new Error('Login Google belum dikonfigurasi (GOOGLE_CLIENT_ID kosong di server).'); window.KANTOR = c.kantor || window.KANTOR;
        return self.muatGis();
      }).then(function () {
        if (!Auth._init) { google.accounts.id.initialize({ client_id: Auth.clientId, callback: Auth.onCred, auto_select: false, cancel_on_tap_outside: true, itp_support: true }); Auth._init = true; }
      });
    },
    /** Pasang tombol resmi Google ke dalam elemen (login: signin_with, daftar: signup_with) */
    tombol: function (el, teks) {
      if (!el) return; el.innerHTML = '<div class="skel h-11 w-56 mx-auto"></div>';
      this.siap().then(function () {
        if (!el.isConnected) return; el.innerHTML = '';
        google.accounts.id.renderButton(el, { type: 'standard', theme: 'filled_blue', size: 'large', text: teks || 'signin_with', shape: 'rectangular', logo_alignment: 'left', width: Math.min(300, Math.max(220, el.parentElement ? el.parentElement.clientWidth - 8 : 280)), locale: 'id' });
      }, function (er) { el.innerHTML = '<p class="text-sm text-red-200 bg-red-900/40 rounded-lg px-3 py-2">' + esc(er.message) + '</p>'; });
    },
    /** Form email kantor (kode 6 angka); muncul hanya bila server sudah mendukung */
    tombolMs: function (el) {
      if (!el) return;
      Q('getConfig', {}, { ttl: 3600e3 }).then(function (c) {
        if (!c.domainKantor || !el.isConnected) return;
        el.innerHTML = '<form class="bg-white rounded-card border border-subtle p-3 space-y-2 text-left w-full sm:w-[300px]" novalidate><label class="lbl" for="okMail">Atau masuk dengan email kantor</label><input id="okMail" type="email" class="field text-slate-900" autocomplete="email" placeholder="nama@' + esc(c.domainKantor[0]) + '"><input id="okKode" class="field text-slate-900 hidden" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Kode 6 angka" aria-label="Kode 6 angka"><p id="okInfo" class="text-xs text-slate-600" role="status"></p><button type="submit" class="btn-primary w-full">Kirim kode</button></form>';
        var f = el.firstChild, mail = $('#okMail', f), kode = $('#okKode', f), info = $('#okInfo', f), b = $('button', f), tahap = 1;
        mail.addEventListener('input', function () { tahap = 1; kode.classList.add('hidden'); b.textContent = 'Kirim kode'; info.textContent = ''; });
        f.addEventListener('submit', function (e) {
          e.preventDefault(); b.disabled = true; info.textContent = 'Mohon tunggu…';
          var email = mail.value.trim();
          var janji = tahap === 1 ? T('mintaKode', { email: email }).then(function () {
            tahap = 2; kode.value = ''; kode.classList.remove('hidden'); kode.focus(); b.textContent = 'Masuk';
            info.textContent = 'Kode dikirim. Cek kotak masuk dan folder Spam. Berlaku 10 menit.';
          }) : T('cekKode', { email: email, kode: kode.value.trim() }).then(function (d) { info.textContent = ''; return Auth.masuk(d.bukti, 'email'); });
          janji.then(function () { b.disabled = false; }, function (er) { b.disabled = false; info.textContent = er.message; });
        });
      }, function () { });
    },
    onCred: function (resp) { if (resp && resp.credential) Auth.masuk(resp.credential); },
    galat: function (pesan) { var e = $('#masukGalat'); if (e) { e.textContent = pesan; e.classList.remove('hidden'); } else U.toast(pesan, 'err'); },
    sesudahMasuk: function (res) {
      var d = res.data, boot = res.sesudah && res.sesudah[0];
      Sesi.simpan(d.token, d.me);
      if (boot && boot.success) { Sesi.bootData = boot.data; Sesi.simpanBoot(boot.data); }
      pendingReg = null; U.toast('Selamat datang, ' + d.me.nama + '.', 'ok');
      shellAktif = ''; if (location.hash === '#/tabel1') Router.tampilkan(); else location.hash = '#/tabel1';
      if (!boot || !boot.success) Sesi.muatBoot();
    },
    masuk: function (idToken, penyedia) {
      var e = $('#masukGalat'); if (e) e.classList.add('hidden'); Data.hapusSemua();
      var tb = $('#aksiMasuk'); if (tb) tb.classList.add('opacity-50', 'pointer-events-none');
      return T('loginGoogle', { idToken: idToken, penyedia: penyedia }, { lengkap: true, sesudah: [['boot', {}], ['getTabel1Data', {}], ['getTabel2Data', {}]] }).then(Auth.sesudahMasuk, function (er) {
        if (tb) tb.classList.remove('opacity-50', 'pointer-events-none');
        if (er.code === 'BELUM_TERDAFTAR') { pendingReg = { idToken: idToken, penyedia: penyedia, email: er.data.email, nama: er.data.nama }; if (location.hash === '#/daftar') Router.tampilkan(); else location.hash = '#/daftar'; U.toast('Email belum terdaftar. Lengkapi pendaftaran.', 'info'); return; }
        Auth.galat(er.message);
      });
    },
    daftar: function (f) {
      var p = { idToken: pendingReg.idToken, penyedia: pendingReg.penyedia, nama: f.nama.value.trim(), asalKantor: f.asal.value };
      return T('registerUser', p, { lengkap: true, sesudah: [['boot', {}], ['getTabel1Data', {}], ['getTabel2Data', {}]] }).then(function (res) { Auth.sesudahMasuk(res); }, function (er) {
        if (er.code === 'TOKEN_INVALID') { pendingReg = null; Router.tampilkan(); U.toast(er.message, 'err'); return false; }
        if (er.code === 'SUDAH_ADA') { pendingReg = null; Router.tampilkan(); }
        throw er;
      });
    },
    keluar: function () {
      U.konfirmasi('Keluar dari SiKonHS?', 'Keluar').then(function (y) {
        if (!y) return; API.panggil('destroySession', {}, { diam: true }).catch(function () { });
        Sesi.hapus(); shellAktif = ''; try { if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); } catch (e) { }
        location.hash = '#/pengumuman'; Router.tampilkan(); U.toast('Anda telah keluar.');
      });
    }
  };
  Sesi.muatBoot = function () { return Q('boot', {}, { paksa: true }).then(function (b) { Sesi.bootData = b; Sesi.simpanBoot(b); shellAktif = ''; Router.tampilkan(); }); };

  /* ============================== HALAMAN PUBLIK ============================== */
  function kartuVideo(r) {
    return '<div class="card overflow-hidden">' + U.ytThumb(r.yt, r.Judul) + (r.Judul ? '<div class="p-3 font-semibold text-slate-900">' + esc(r.Judul) + '</div>' : '') + '</div>';
  }
  function kartuTautan(r) {
    var pl = U.platform(r.url);
    var atas = r.sampul ? '<div class="aspect-[16/9] bg-slate-100 overflow-hidden"><img loading="lazy" decoding="async" class="w-full h-full object-cover" alt="" src="' + esc(U.srcFoto(r.sampul)) + '"></div>'
      : '<div class="aspect-[16/9] grid place-items-center ' + pl.kelas + '">' + ic(pl.ikon, '!w-12 !h-12') + '</div>';
    return '<a class="card overflow-hidden flex flex-col hover:shadow-md transition-shadow" target="_blank" rel="noopener noreferrer" href="' + esc(r.url) + '" aria-label="Buka ' + esc(r.Judul) + ' di ' + esc(pl.nama) + ' (tab baru)" data-tautan>' + atas +
      '<div class="p-4 flex-1 flex flex-col gap-2"><span class="pill self-start ' + pl.kelas + '">' + ic(pl.ikon) + esc(pl.nama) + '</span><h3 class="font-bold text-slate-900 break-words">' + esc(r.Judul) + '</h3>' +
      (r.ket ? '<p class="text-sm text-slate-600 line-clamp-3 break-words">' + esc(r.ket) + '</p>' : '') +
      '<div class="mt-auto pt-2 flex items-center justify-between gap-3 text-sm"><span class="text-slate-500 truncate">' + esc(pl.host) + '</span><span class="inline-flex items-center gap-1 font-semibold text-brand shrink-0">Buka' + ic('external-link') + '</span></div></div></a>';
  }
  function tataTertib(r) {
    var baris = String(r.Isi || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean), bernomor = baris.length > 1 && baris.every(function (x) { return /^\d+[.)]\s/.test(x); });
    var isi = bernomor ? '<ol class="list-decimal pl-5 space-y-3">' + baris.map(function (x) { return '<li>' + esc(x.replace(/^\d+[.)]\s+/, '')) + '</li>'; }).join('') + '</ol>' : baris.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
    return '<section class="card border-l-4 !border-l-brand p-5 md:p-6"><h2 class="text-xl font-bold text-slate-900 mb-3">' + esc(r.Judul || 'Tata Tertib Penggunaan') + '</h2><div class="space-y-3 text-slate-700 leading-relaxed">' + isi + '</div></section>';
  }
  Halaman.pengumuman = {
    publik: true, judul: 'Pengumuman',
    muat: function () { return [['getPengumuman', {}], ['getConfig', {}]]; },
    render: function (ctx) {
      return Promise.all([Q('getPengumuman', {}), Q('getConfig', {}, { ttl: 3600e3 })]).then(function (h) {
        var rows = h[0].rows, vid = rows.filter(function (r) { return r.Tipe === 'video' && r.yt; }), foto = rows.filter(function (r) { return r.Tipe === 'foto'; }), teks = rows.filter(function (r) { return r.Tipe === 'teks'; }), tautan = rows.filter(function (r) { return r.Tipe === 'tautan' && r.url; });
        var masuk = Sesi.token ? '<a class="btn bg-white text-brand hover:bg-blue-50 min-w-[220px]" href="#/tabel1">' + ic('table-2') + 'Buka Aplikasi</a>' :
          '<div id="gBtn" class="min-h-[44px] w-full sm:w-[300px] flex justify-center"></div><div id="msBtn" class="w-full sm:w-auto empty:hidden"></div><a class="btn bg-white text-brand hover:bg-blue-50 w-full sm:w-auto sm:min-w-[120px]" href="#/daftar">' + ic('user-plus') + 'Daftar</a>';
        return '<section class="bg-gradient-to-b from-slate-900 to-[#0b1a4a] text-white"><div class="max-w-5xl mx-auto px-4 py-10 md:py-14 text-center" style="padding-top:max(2.5rem,env(safe-area-inset-top))">' +
          '<div class="inline-block bg-white rounded-2xl px-5 py-3 shadow-lg">' + U.logos('hero') + '</div>' +
          '<h1 class="text-4xl md:text-5xl font-bold mt-6">SiKonHS</h1><p class="text-xl md:text-2xl font-semibold text-slate-100 mt-1">Sistem Konfirmasi HS</p><p class="text-sm text-slate-300 mt-1">Bea Cukai Halim &amp; PT Trakindo Utama</p>' +
          '<div id="aksiMasuk" class="mt-7 flex flex-col sm:flex-row gap-3 justify-center items-center">' + masuk + '</div><p id="masukGalat" class="hidden mt-3 text-sm bg-red-900/50 text-red-100 rounded-lg px-3 py-2 inline-block" role="alert"></p></div></section>' +
          '<div class="max-w-5xl mx-auto px-4 py-8 md:py-10 space-y-10">' +
          (vid.length ? '<section><h2 class="text-xl font-bold text-slate-900 mb-4">Video Pengumuman &amp; Panduan</h2><div class="grid gap-4 sm:grid-cols-2">' + vid.map(kartuVideo).join('') + '</div></section>' : '') +
          (foto.length ? '<section><h2 class="text-xl font-bold text-slate-900 mb-4">Foto Kegiatan</h2><div class="grid grid-cols-2 md:grid-cols-4 gap-3">' + foto.map(function (r) { return '<button type="button" data-aksi="foto" data-src="' + esc(U.srcFoto(r.Isi)) + '" class="block rounded-card overflow-hidden border border-subtle bg-slate-100 aspect-[4/3]" aria-label="' + esc(r.Judul || 'Foto kegiatan') + '"><img loading="lazy" decoding="async" class="w-full h-full object-cover" alt="' + esc(r.Judul || 'Foto kegiatan') + '" src="' + esc(U.srcFoto(r.Isi)) + '"></button>'; }).join('') + '</div></section>' : '') +
          (tautan.length ? '<section><h2 class="text-xl font-bold text-slate-900 mb-4">Tautan &amp; Informasi Lainnya</h2><div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">' + tautan.map(kartuTautan).join('') + '</div></section>' : '') +
          teks.map(tataTertib).join('') +
          (!rows.length ? '<div class="card p-8 text-center text-slate-500">Belum ada pengumuman.</div>' : '') + '</div>';
      });
    },
    setelah: function () { if (!Sesi.token) { Auth.tombol($('#gBtn'), 'signin_with'); Auth.tombolMs($('#msBtn')); } }
  };

  /* ---------- Registrasi ---------- */
  Halaman.daftar = {
    publik: true, judul: 'Daftar',
    muat: function () { return [['getConfig', {}]]; },
    render: function () {
      return Q('getConfig', {}, { ttl: 3600e3 }).then(function (c) {
        var kantor = (c.kantor || []).map(function (k) { return '<option value="' + esc(k) + '">' + esc(k) + '</option>'; }).join('');
        var kepala = '<div class="bg-slate-900 min-h-screen py-8 px-4" style="padding-top:max(2rem,env(safe-area-inset-top))"><div class="max-w-md mx-auto"><div class="text-center mb-6"><div class="inline-block bg-white rounded-2xl px-5 py-3 shadow-lg">' + U.logos('hero') + '</div><h1 class="text-3xl font-bold text-white mt-5">SiKonHS</h1><p class="text-slate-300">Sistem Konfirmasi HS</p></div>';
        var kaki = '<p class="text-center mt-5"><a class="text-slate-300 underline" href="#/pengumuman">← Kembali ke Pengumuman</a></p></div></div>';
        if (!pendingReg) return kepala + '<div class="bg-white rounded-login shadow-xl p-6 space-y-4 text-center"><h2 class="text-xl font-bold text-slate-900">Daftar Akun Baru</h2><p class="text-slate-600 text-sm">Pilih akun <b>Gmail</b> atau <b>email kantor</b> yang akan Anda gunakan. Tidak perlu membuat kata sandi.</p><div id="aksiMasuk"><div id="gBtn" class="min-h-[44px] flex justify-center"></div><div id="msBtn" class="mt-3 empty:hidden"></div></div><p id="masukGalat" class="hidden text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2" role="alert"></p><p class="text-xs text-slate-500">Akun baru otomatis berstatus <b>Tamu (hanya lihat)</b>. Hak mengisi data diberikan oleh admin.</p></div>' + kaki;
        return kepala + '<form id="formDaftar" class="bg-white rounded-login shadow-xl p-6 space-y-4" novalidate><h2 class="text-xl font-bold text-slate-900">Lengkapi Pendaftaran</h2>' +
          '<div><label class="lbl" for="rgNama">Nama Lengkap <span class="text-red-600">*</span></label><input id="rgNama" name="nama" class="field" autocomplete="name" maxlength="100" value="' + esc(pendingReg.nama) + '" required></div>' +
          '<div><label class="lbl" for="rgAsal">Asal Kantor <span class="text-red-600">*</span></label><select id="rgAsal" name="asal" class="field" required><option value="">— Pilih asal kantor —</option>' + kantor + '</select></div>' +
          '<div><label class="lbl" for="rgMail">Alamat Email</label><div class="relative"><input id="rgMail" class="field bg-slate-100 pr-10 text-slate-600" value="' + esc(pendingReg.email) + '" disabled><span class="absolute right-3 top-3 text-emerald-600" title="Terverifikasi">' + ic('badge-check') + '</span></div><p class="text-xs text-slate-500 mt-1">Terisi otomatis dari akun yang dipakai masuk dan tidak dapat diubah.</p></div>' +
          '<p class="text-sm text-red-700 font-semibold hidden" id="rgGalat" role="alert"></p><button type="submit" class="btn-primary w-full">' + ic('user-plus') + 'Daftar &amp; Masuk</button></form>' + kaki;
      });
    },
    setelah: function () {
      if (!pendingReg) { Auth.tombol($('#gBtn'), 'signup_with'); Auth.tombolMs($('#msBtn')); }
      var f = $('#formDaftar'); if (!f) return;
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var g = $('#rgGalat'), b = $('button[type=submit]', f); g.classList.add('hidden');
        if (!f.nama.value.trim()) { g.textContent = 'Nama lengkap wajib diisi.'; g.classList.remove('hidden'); return f.nama.focus(); }
        if (!f.asal.value) { g.textContent = 'Pilih asal kantor.'; g.classList.remove('hidden'); return f.asal.focus(); }
        b.disabled = true; var lama = b.innerHTML; b.innerHTML = ic('loader-circle', 'animate-spin') + ' Mendaftarkan…';
        Auth.daftar(f).catch(function (er) { b.disabled = false; b.innerHTML = lama; g.textContent = er.message; g.classList.remove('hidden'); });
      });
    }
  };

  /* ============================== EVENT GLOBAL ============================== */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-aksi]'); if (!el) return; var a = el.getAttribute('data-aksi');
    switch (a) {
      case 'keluar': Auth.keluar(); break;
      case 'menu': var d = $('#drawer'); d.classList.toggle('hidden'); el.setAttribute('aria-expanded', String(!d.classList.contains('hidden'))); break;
      case 'tutup-menu': $('#drawer').classList.add('hidden'); break;
      case 'coba-lagi': Router.render(false); break;
      case 'putar-yt': U.putarYt(el); break;
      case 'foto': U.lightbox(el.getAttribute('data-src')); break;
      case 'modal-tutup': U.tutupModal(); break;
      case 'modal-latar': if (e.target === el) U.tutupModal(); break;
      default: if (Halaman._aksi) Halaman._aksi(a, el, e);
    }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('#modalRoot').firstChild) U.tutupModal(); });
  ['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (Halaman._ubah) Halaman._ubah(ev, e.target, e); }); });
  /* prefetch niat: kursor/jari mendekati menu → ambil data halaman lebih dulu */
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a) return;
      var id = a.getAttribute('href').slice(2).split('?')[0], h = Halaman[id];
      if (!h || !h.muat || (!h.publik && !Sesi.token) || Date.now() - (niat[id] || 0) < 30000) return; niat[id] = Date.now(); Data.prefetch(h.muat({}), true);
    }, { passive: true });
  });
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  window.matchMedia('(max-width: 767px)').addEventListener('change', function () { if (Router.cur && (Router.cur.id === 'tabel1' || Router.cur.id === 'pengguna')) Router.render(true); });

  /* ============================== BOOT ============================== */
  window.App = {
    gambarUlang: function () { shellAktif = ''; Router.tampilkan(); },
    mulai: function () {
      API.hangatkan();
      var ms = MS.tangkap();                                 // kembali dari halaman login Microsoft
      if (ms) {
        Router.tampilkan(); U.toast('Memproses login Microsoft…', 'info');
        ms.then(function (t) { Auth.masuk(t, 'microsoft'); }, function (er) { U.toast(er.message, 'err'); });
      } else if (Sesi.muat()) {
        var b = Sesi.bootTersimpan();
        if (b) {                                            // F5 tanpa menunggu: kerangka + data dari sesi tersimpan
          Sesi.bootData = b; Data.pulihkanSesi(); Router.tampilkan();
          API.panggil('boot', {}, { diam: true }).then(function (nb) { if (JSON.stringify(nb) !== JSON.stringify(b)) { Sesi.bootData = nb; Sesi.simpanBoot(nb); shellAktif = ''; Router.tampilkan(); } }).catch(function () { });
        } else {
          Q('boot', {}, { paksa: true }).then(function (nb) { Sesi.bootData = nb; Sesi.simpanBoot(nb); Router.tampilkan(); }, function () { Router.tampilkan(); });
          Shell.publik(); $('#isi').innerHTML = Halaman._kerangka();
        }
        if (Sesi.bootData) { var m = Sesi.bootData.menu || []; Data.prefetch(m.slice(0, 4).reduce(function (a, x) { var h = Halaman[x.id]; return h && h.muat ? a.concat(h.muat({})) : a; }, [])); }
      } else { Router.tampilkan(); Data.prefetch([['getConfig', {}]]); }
    }
  };
  window.Shell = Shell;
})();
