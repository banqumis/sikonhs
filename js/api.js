/* api.js — SiKonHS · klien REST (fetch text/plain → tanpa preflight CORS) + lapisan data cepat
 * Pola gas-scale-turbo2: SWR 30 dtk · dedupe · batcher per tik · epoch tulis · _sesudah · prefetch
 * Halaman TIDAK pernah memanggil fetch langsung; semua lewat Q() (baca) dan T() (tulis). */
(function () {
  'use strict';
  var CFG = window.APP_CONFIG || {}, U = window.UI;
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }

  function ApiError(code, message, data) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.data = data || null; }
  ApiError.prototype = Object.create(Error.prototype); window.ApiError = ApiError;

  /* ---------- bilah progres (hanya untuk panggilan yang terlihat) ---------- */
  var Muat = { n: 0, t: null, mulai: function () { var b = U.$('#muatBar'); if (!b) return; if (this.n++ === 0) { b.style.opacity = 1; b.style.width = '35%'; var s = this; clearTimeout(this.t); this.t = setTimeout(function () { b.style.width = '70%'; }, 400); } },
    selesai: function () { var b = U.$('#muatBar'); if (!b) return; if (--this.n <= 0) { this.n = 0; b.style.width = '100%'; setTimeout(function () { b.style.opacity = 0; b.style.width = '0'; }, 220); } } };

  var BACA = {}; ['getConfig', 'getPengumuman', 'getPengumumanAdmin', 'boot', 'getTabel1Data', 'getTabel2Data', 'getUsers'].forEach(function (a) { BACA[a] = 1; });

  /* ---------- sesi: token 6 jam di localStorage; cache data hanya di sessionStorage ---------- */
  var KS = 'sikonhs_sesi';
  var Sesi = window.Sesi = {
    token: '', me: null, uid: '',
    muat: function () { try { var o = JSON.parse(localStorage.getItem(KS) || 'null'); if (o && o.token && o.x > Date.now()) { this.token = o.token; this.me = o.me; this.uid = o.me.email; API.token = o.token; return true; } localStorage.removeItem(KS); } catch (e) { } return false; },
    simpan: function (token, me) { this.token = token; if (me) { this.me = me; this.uid = me.email; } API.token = token; try { localStorage.setItem(KS, JSON.stringify({ token: token, me: this.me, x: Date.now() + 6 * 3600e3 - 60000 })); } catch (e) { } },
    simpanToken: function (token) { this.simpan(token, null); },
    hapus: function () { try { localStorage.removeItem(KS); sessionStorage.removeItem('boot_' + this.uid); } catch (e) { } Data.hapusSemua(); this.token = ''; this.me = null; API.token = ''; },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
    simpanBoot: function (b) { try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { } },
    berakhir: function (pesan) { if (!this.token) return; this.hapus(); U.tutupModal(); location.hash = '#/pengumuman'; U.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'err'); if (window.App) App.gambarUlang(); }
  };

  /* ---------- API ---------- */
  var API = window.API = {
    token: '', lastMs: 0, putus: false,
    panggil: function (action, payload, o) {
      o = o || {}; var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) Sesi.simpanToken(res.tokenBaru);
        if (res.ms != null) self.lastMs = res.ms;
        if (res.nq > 0) kurasNotif();
        if (!res.success) {
          if (res.sessionExpired && action !== 'loginGoogle') Sesi.berakhir(res.message);
          throw new ApiError(res.code, res.message, res.data);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) { if (!o.diam) Muat.selesai(); throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.'); });
    },
    _kirim: function (req, o, coba) {
      var self = this, ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      if (!CFG.GAS_URL || /XXXX/.test(CFG.GAS_URL)) { clearTimeout(batas); return Promise.reject(new ApiError('KONFIG', 'Alamat server belum diisi di js/config.js.')); }
      return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
        .then(function (res) {
          self.putus = false;
          if (!res.success && res.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          self.putus = true;                                   // TULIS tidak pernah diulang saat jaringan putus
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function () { try { var t = +sessionStorage.getItem('warm') || 0; if (Date.now() - t < 240000 || !CFG.GAS_URL) return; sessionStorage.setItem('warm', Date.now()); fetch(CFG.GAS_URL + '?w=app', { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
  };
  var kurasNotif = U.debounce(function () { API.panggil('kurasNotif', {}, { diam: true }).catch(function () { }); }, 600);

  /* ---------- lapisan data ---------- */
  var Data = window.Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl; this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch; if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d); self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k] && window.Router) Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); } self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam }); });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) Sesi.simpanToken(r.tokenBaru);
              if (r.success) j.ok(r.data); else { if (r.sessionExpired) Sesi.berakhir(r.message); j.gagal(new ApiError(r.code, r.message, r.data)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    /** Tombol Segarkan: lewati cache server & klien (mis. setelah Sheets diedit langsung) */
    segarkan: function (a, p) { var self = this; return API.panggil(a, Object.assign({ _fresh: true }, p || {})).then(function (d) { self.c[self.kunci(a, p)] = { d: d, t: Date.now(), h: hashData(d) }; self.simpanSesi(); return d; }); },
    /* TULIS: semua cache ditandai wajib-baru; hasil _sesudah langsung mengisi cache (0 panggilan tambahan) */
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.success && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
      this.simpanSesi();
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; this.dipakai = {}; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: U.debounce(function () { try { if (!Sesi.uid) return; var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 12).forEach(function (k) { o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; delete o[k].tulis; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  window.Q = function (a, p, o) { return Data.ambil(a, p, o); };
  window.T = function (a, p, o) { return API.panggil(a, p, o); };
})();
