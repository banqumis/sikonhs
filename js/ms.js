/* ms.js — SiKonHS · login Microsoft (alur kode otorisasi + PKCE, tanpa pustaka, tanpa rahasia) */
(function () {
  var BASE = 'https://login.microsoftonline.com/organizations/oauth2/v2.0/', K = 'sikonhs_ms';
  function alamat() { return location.origin + location.pathname.replace(/index\.html$/, ''); }
  function b64(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function acak() { return b64(crypto.getRandomValues(new Uint8Array(32))); }
  window.MS = {
    mulai: function (clientId) {
      var s = { v: acak(), s: acak(), c: clientId };
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s.v)).then(function (h) {
        sessionStorage.setItem(K, JSON.stringify(s));
        location.assign(BASE + 'authorize?' + new URLSearchParams({ client_id: clientId, response_type: 'code', response_mode: 'query', redirect_uri: alamat(), scope: 'openid profile email', state: s.s, nonce: acak(), code_challenge: b64(h), code_challenge_method: 'S256', prompt: 'select_account' }));
      });
    },
    /** Bila halaman ini hasil kembali dari Microsoft: Promise berisi ID token. Selain itu null. */
    tangkap: function () {
      var q = new URLSearchParams(location.search), s = null;
      if (!q.get('code') && !q.get('error')) return null;
      try { s = JSON.parse(sessionStorage.getItem(K)); sessionStorage.removeItem(K); } catch (e) { }
      if (!s || q.get('state') !== s.s) return null;
      history.replaceState(null, '', alamat() + '#/pengumuman');
      if (q.get('error')) {
        var d = q.get('error_description') || '';
        return Promise.reject(new Error(/AADSTS(65001|90094|900971?)|consent_required/.test(d + q.get('error')) ?
          'Kantor Anda mewajibkan persetujuan admin IT untuk login Microsoft. Sementara ini silakan masuk dengan Gmail.' : 'Login Microsoft dibatalkan atau gagal. Coba lagi.'));
      }
      return fetch(BASE + 'token', { method: 'POST', body: new URLSearchParams({ client_id: s.c, grant_type: 'authorization_code', code: q.get('code'), redirect_uri: alamat(), code_verifier: s.v }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.id_token) throw new Error('Login Microsoft gagal. Coba lagi.'); return j.id_token; });
    }
  };
})();
