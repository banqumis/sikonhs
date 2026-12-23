/* halaman.js — SiKonHS · Tabel 1, Tabel 2, Kelola Pengguna, Kelola Pengumuman */
(function () {
  'use strict';
  var U = window.UI, ic = U.ic, esc = U.esc, $ = U.$, $$ = U.$$, H = window.Halaman, HST = window.HST;
  var ROWS1 = [], ROWS2 = [], USERS = [], PENG = [], aktif = null;

  function isUrl(s) { return /^https?:\/\/\S+$/i.test(String(s || '').trim()); }
  function pil(v) {
    return v === 'SAMA' ? '<span class="pill-ok">' + ic('circle-check') + 'SAMA</span>' : v === 'BERBEDA' ? '<span class="pill-bad">' + ic('circle-x') + 'BERBEDA</span>' : '<span class="text-slate-400">-</span>';
  }
  function tautan(v, label, cls) { return isUrl(v) ? '<a class="' + (cls || 'text-brand') + ' font-semibold underline" target="_blank" rel="noopener noreferrer" href="' + esc(v.trim()) + '">' + esc(label) + '</a>' : (v ? '<span class="break-words">' + esc(v) + '</span>' : '<span class="text-slate-400">-</span>'); }
  function dash(v) { return v ? esc(v) : '<span class="text-slate-400">-</span>'; }
  function tombolMuat(aksi, sisa) { return '<div class="text-center mt-4"><button type="button" class="btn-secondary w-full md:w-auto md:min-w-[240px]" data-aksi="' + aksi + '">Muat lebih banyak (' + sisa + ' lagi)</button></div>'; }
  function kosong(teks) { return '<div class="card p-8 text-center text-slate-500">' + esc(teks) + '</div>'; }
  function fld(label, name, val, o) {
    o = o || {}; var id = 'f_' + name, wajib = o.wajib ? ' <span class="text-red-600">*</span>' : '';
    var inp = o.area ? '<textarea id="' + id + '" name="' + name + '" class="field' + (o.mono ? ' mono' : '') + '" rows="' + (o.baris || 3) + '" maxlength="' + (o.maks || 500) + '"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>' + esc(val || '') + '</textarea>'
      : '<input id="' + id + '" name="' + name + '" type="' + (o.tipe || 'text') + '" class="field' + (o.mono ? ' mono' : '') + '" value="' + esc(val || '') + '" maxlength="' + (o.maks || 200) + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + ' autocomplete="off">';
    return '<div class="' + (o.lebar ? 'md:col-span-2' : '') + '"><label class="lbl" for="' + id + '">' + esc(label) + wajib + '</label>' + inp + (o.bantu ? '<p class="text-xs text-slate-500 mt-1">' + o.bantu + '</p>' : '') + '</div>';
  }
  function kepala(judul, jumlah, sub, tombol) {
    return '<div class="card p-4 md:p-5 mb-4 flex flex-col md:flex-row md:items-center gap-3 md:justify-between"><div class="min-w-0"><div class="flex items-center gap-3 flex-wrap"><h1 class="text-xl md:text-2xl font-bold text-slate-900">' + esc(judul) + '</h1>' + (jumlah ? '<span class="pill-info">' + esc(jumlah) + '</span>' : '') + '</div>' + (sub ? '<p class="text-sm text-slate-600 mt-1">' + esc(sub) + '</p>' : '') + '</div><div class="flex flex-wrap gap-2 md:shrink-0">' + tombol + '</div></div>';
  }
  var BTN_CACHE = '<button type="button" class="btn-secondary flex-1 md:flex-none" data-aksi="bersih-cache" title="Buang cache seluruh aplikasi (data di Sheets tidak dihapus)">' + ic('eraser') + '<span>Bersihkan Cache</span></button>';
  var BTN_SEGARKAN = '<button type="button" class="btn-secondary !px-3" data-aksi="segarkan" aria-label="Segarkan data" title="Segarkan data">' + ic('refresh-cw') + '</button>';

  /* ====================================================================== TABEL 1 */
  function lolosFilter(r) {
    var f = HST.tabel1, c = f.cari.trim().toLowerCase();
    if (c && [r.No_urut_brg, r.Nama_user_bc, r.No_PIB, r.Uraian_barang, r.tipe, r.HS_sementara, r.PN, r.HS_Validasi, r.DESCRIPTION, r.Nama_user_tr].join(' ').toLowerCase().indexOf(c) < 0) return false;
    if (f.filter === 'belum') return !r.Tgl_konfirmasi && !r.HS_Validasi;
    if (f.filter === 'SAMA' || f.filter === 'BERBEDA') return r.Pendapat_klasifikasi === f.filter;
    if (f.filter === 'telat') return !r.Tgl_konfirmasi && U.hitungHari(r.Tgl_bertanya, '').telat;
    return true;
  }
  function aksiBaris(r, penuh) {
    var role = Sesi.me.role, b = '<button type="button" class="btn-secondary btn-sm ' + (penuh ? 'flex-1' : '!px-2.5') + '" data-aksi="detail-t1" data-id="' + esc(r.No_urut_brg) + '" aria-label="Lihat detail No. ' + esc(r.No_urut_brg) + '" title="Detail">' + ic('eye') + (penuh ? 'Detail' : '') + '</button>';
    if (U.can.bc(role)) b += '<button type="button" class="btn-secondary btn-sm font-bold ' + (penuh ? 'flex-1' : '') + '" data-aksi="edit-bc" data-id="' + esc(r.No_urut_brg) + '">' + ic('pencil') + 'Edit BC</button>';
    if (U.can.tr(role)) {
      if (U.terkunciTr(r, role)) b += '<span class="' + (penuh ? 'flex-1' : '') + '" title="Terkunci: sudah lebih dari ' + U.BATAS_UBAH_TR + ' hari sejak tanggal konfirmasi. Hubungi admin bila perlu koreksi."><button type="button" class="btn-secondary btn-sm font-bold w-full opacity-60 cursor-not-allowed" disabled aria-disabled="true" data-terkunci="1">' + ic('lock') + 'Terkunci</button></span>';
      else b += '<button type="button" class="btn-secondary btn-sm font-bold ' + (penuh ? 'flex-1' : '') + '" data-aksi="konfirmasi" data-id="' + esc(r.No_urut_brg) + '">' + ic('badge-check') + (r.Tgl_konfirmasi ? 'Ubah Konfirmasi' : 'Konfirmasi') + '</button>';
    }
    return '<div class="flex gap-2 ' + (penuh ? 'flex-wrap' : 'justify-end') + '">' + b + '</div>';
  }
  function barisTabel(r) {
    var clamp = function (t, w) { return '<div class="' + w + ' line-clamp-2 break-words" title="' + esc(t) + '">' + dash(t) + '</div>'; };
    return '<tr><td class="font-semibold">' + esc(r.No_urut_brg) + '</td><td class="whitespace-nowrap">' + dash(r.Nama_user_bc) + '</td><td class="whitespace-nowrap">' + dash(U.tglIso(r.Tgl_bertanya)) + '</td><td class="mono text-slate-500 whitespace-nowrap">' + dash(r.No_PIB) + '</td><td class="whitespace-nowrap">' + dash(U.tglIso(r.Tgl_PIB)) + '</td><td>' + dash(r.No_item) + '</td>' +
      '<td class="font-medium min-w-[14rem] max-w-[18rem]"><div class="line-clamp-2 break-words" title="' + esc(r.Uraian_barang) + '">' + esc(r.Uraian_barang) + '</div></td><td class="mono text-slate-500 whitespace-nowrap">' + dash(r.tipe) + '</td><td class="mono font-bold whitespace-nowrap">' + dash(r.HS_sementara) + '</td>' +
      '<td class="min-w-[9rem] max-w-[14rem]"><div class="line-clamp-2 break-words">' + (r.Lain2 ? U.linkify(r.Lain2) : '<span class="text-slate-400">-</span>') + '</div></td><td class="whitespace-nowrap">' + tautan(r.url_caterpillar, 'Link Cat', 'text-amber-800') + '</td>' +
      '<td>' + pil(r.Pendapat_klasifikasi) + '</td><td class="mono font-bold whitespace-nowrap">' + dash(r.HS_penetapan) + '</td><td class="max-w-[10rem]">' + tautan(r.SPTNP, 'Link SPTNP') + '</td>' +
      '<td class="text-center whitespace-nowrap">' + U.hariHtml(r.Tgl_bertanya, r.Tgl_konfirmasi) + '</td><td class="whitespace-nowrap">' + dash(U.tglIso(r.Tgl_konfirmasi)) + '</td><td class="whitespace-nowrap">' + dash(r.Nama_user_tr) + '</td><td class="mono whitespace-nowrap">' + dash(r.PN) + '</td>' +
      '<td class="min-w-[10rem] max-w-[14rem]">' + clamp(r.DESCRIPTION, '') + '</td><td class="mono font-bold whitespace-nowrap">' + dash(r.HS_Validasi) + '</td><td class="min-w-[11rem] max-w-[16rem]">' + clamp(r.PENJELASAN, '') + '</td><td class="aksi">' + aksiBaris(r, false) + '</td></tr>';
  }
  function tabelT1(rows) {
    return '<div class="card overflow-hidden"><div class="tbl-scroll" tabindex="0" aria-label="Tabel daftar barang"><table class="tbl"><thead>' +
      '<tr class="g1"><th colspan="11" class="h-bc">Kelompok Bea Cukai (Kolom 1–11)</th><th colspan="3" class="h-hasil">Hasil (Kolom 12–14)</th><th colspan="7" class="h-tr">Kelompok Trakindo (Hari Berjalan &amp; Kolom 15–20)</th><th rowspan="2" class="aksi" style="top:0">Aksi</th></tr>' +
      '<tr class="g2"><th class="h-bc">No</th><th class="h-bc">User BC</th><th class="h-bc">Tgl Bertanya</th><th class="h-bc">No PIB</th><th class="h-bc">Tgl PIB</th><th class="h-bc">No Item</th><th class="h-bc">Uraian Barang</th><th class="h-bc">Tipe</th><th class="h-bc">HS Sementara</th><th class="h-bc">Lain2</th><th class="h-bc">Link Caterpillar</th>' +
      '<th class="h-hasil h-amber">Pendapat Klasifikasi</th><th class="h-hasil2">HS Penetapan</th><th class="h-hasil2">Link SPTNP</th>' +
      '<th class="h-tr text-center">Hari Berjalan</th><th class="h-tr">Tgl Konfirmasi</th><th class="h-tr">User TR</th><th class="h-tr">PN</th><th class="h-tr">Description</th><th class="h-tr">HS Validasi</th><th class="h-tr">Penjelasan</th></tr></thead><tbody>' + rows.map(barisTabel).join('') + '</tbody></table></div></div>';
  }
  function grup(judul, kelas, isi) { return '<div class="rounded-lg border border-subtle overflow-hidden"><div class="px-3 py-1.5 text-sm font-bold ' + kelas + '">' + judul + '</div><dl class="divide-y divide-slate-100 text-sm">' + isi + '</dl></div>'; }
  function dl(k, v, mono) { return '<div class="flex justify-between gap-4 px-3 py-2"><dt class="text-slate-500 shrink-0">' + esc(k) + '</dt><dd class="text-right font-medium text-slate-900 break-words min-w-0 ' + (mono ? 'mono' : '') + '">' + v + '</dd></div>'; }
  function kartuT1(r) {
    var h = U.hitungHari(r.Tgl_bertanya, r.Tgl_konfirmasi), id = esc(r.No_urut_brg);
    return '<article class="card p-4 space-y-3"><div class="flex items-start justify-between gap-3"><div class="min-w-0"><div class="text-sm font-bold text-slate-700">No. ' + id + '</div><h3 class="text-lg font-bold text-slate-900 leading-snug break-words">' + esc(r.Uraian_barang) + '</h3><p class="text-sm text-slate-600 mt-1">PIB ' + dash(r.No_PIB) + ' / item ' + dash(r.No_item) + '</p></div>' +
      '<div class="shrink-0 rounded-lg border px-3 py-1.5 text-center ' + (h.telat ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-subtle') + '"><div class="text-[11px] font-semibold ' + (h.telat ? 'text-overdue' : 'text-slate-500') + '">Hari Berjalan</div>' + U.hariHtml(r.Tgl_bertanya, r.Tgl_konfirmasi) + '</div></div>' +
      '<div class="grid grid-cols-[1fr_1fr_1.3fr] gap-2 text-sm"><div class="rounded-lg bg-slate-50 border border-subtle p-2"><div class="text-[11px] font-semibold text-slate-500">HS Sementara</div><div class="mono font-bold break-all">' + dash(r.HS_sementara) + '</div></div><div class="rounded-lg bg-slate-50 border border-subtle p-2"><div class="text-[11px] font-semibold text-slate-500">HS Validasi</div><div class="mono font-bold break-all">' + dash(r.HS_Validasi) + '</div></div><div class="rounded-lg bg-slate-50 border border-subtle p-2"><div class="text-[11px] font-semibold text-slate-500 mb-0.5">Status</div>' + pil(r.Pendapat_klasifikasi) + '</div></div>' +
      '<button type="button" class="btn-secondary w-full text-brand-dark" data-aksi="detail-kartu" aria-expanded="false">' + '<span>Lihat detail</span>' + ic('chevron-down') + '</button>' +
      '<div class="detail hidden space-y-3">' +
      grup('Bea Cukai', 'bg-[#1E3A8A] text-white', dl('User BC', dash(r.Nama_user_bc)) + dl('Tgl bertanya', dash(U.tglPendek(r.Tgl_bertanya))) + dl('Tgl PIB', dash(U.tglPendek(r.Tgl_PIB))) + dl('Tipe', dash(r.tipe), 1) + dl('Lain2', r.Lain2 ? U.linkify(r.Lain2) : '-') + dl('Link Caterpillar', tautan(r.url_caterpillar, 'Link Cat', 'text-amber-800'))) +
      grup('Hasil', 'bg-slate-800 text-white', dl('HS Penetapan', dash(r.HS_penetapan), 1) + dl('Link SPTNP', tautan(r.SPTNP, 'Link SPTNP'))) +
      grup('Trakindo', 'bg-yellow-300 text-slate-900', dl('Tgl konfirmasi', dash(U.tglPendek(r.Tgl_konfirmasi))) + dl('User TR', dash(r.Nama_user_tr)) + dl('PN', dash(r.PN), 1) + dl('Description', dash(r.DESCRIPTION)) + dl('Penjelasan', dash(r.PENJELASAN))) + '</div>' +
      aksiBaris(r, true) + '</article>';
  }
  function daftarT1() {
    var f = ROWS1.filter(lolosFilter), mob = U.mobile(), tampil = HST.tabel1.tampil || (mob ? 20 : 100), lihat = f.slice(0, tampil);
    if (!f.length) return kosong(ROWS1.length ? 'Tidak ada data yang cocok dengan pencarian/filter.' : 'Belum ada data barang.');
    return (mob ? '<div class="space-y-4">' + lihat.map(kartuT1).join('') + '</div>' : tabelT1(lihat)) + (f.length > lihat.length ? tombolMuat('muat-lagi-t1', f.length - lihat.length) : '');
  }
  H.tabel1 = {
    judul: 'Tabel 1: Daftar Barang', muat: function () { return [['getTabel1Data', {}]]; },
    render: function () {
      return Q('getTabel1Data', {}).then(function (d) {
        ROWS1 = d.rows; var role = Sesi.me.role, st = HST.tabel1;
        var tombol = (U.can.bc(role) ? '<button type="button" class="btn-primary flex-1 md:flex-none" data-aksi="buat-bc">' + ic('plus') + 'Buat Pertanyaan Barang</button>' : '') + BTN_SEGARKAN;
        var alat = '<div class="flex flex-col sm:flex-row gap-2 mb-4"><div class="relative flex-1"><span class="absolute left-3 top-3 text-slate-400">' + ic('search') + '</span><input id="cariT1" type="search" class="field pl-10" placeholder="Cari no, uraian, PIB, HS, PN…" value="' + esc(st.cari) + '" aria-label="Cari barang"></div>' +
          '<select id="filterT1" class="field sm:w-60" aria-label="Filter status">' + [['semua', 'Semua status'], ['belum', 'Belum dikonfirmasi'], ['telat', 'Terlambat (> 10 hari)'], ['SAMA', 'Hasil SAMA'], ['BERBEDA', 'Hasil BERBEDA']].map(function (o) { return '<option value="' + o[0] + '"' + (st.filter === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>';
        return kepala('Daftar Barang (Klarifikasi HS Code)', d.total + ' data', 'Bea Cukai mengisi kolom 1-14 | PT Trakindo Utama mengisi kolom 15-20', tombol) + alat + '<div id="daftarT1">' + daftarT1() + '</div>';
      });
    }
  };
  function cariBarang(id) { return ROWS1.filter(function (r) { return String(r.No_urut_brg) === String(id); })[0]; }

  function detailT1(r) {
    var h = U.hitungHari(r.Tgl_bertanya, r.Tgl_konfirmasi);
    U.modal({ judul: 'Detail Barang No. ' + r.No_urut_brg, tanpaSimpan: true, isi: '<div class="space-y-3"><div class="flex items-center justify-between gap-3"><div class="font-bold text-lg text-slate-900 break-words min-w-0">' + esc(r.Uraian_barang) + '</div><div class="text-right shrink-0"><div class="text-[11px] font-semibold text-slate-500">Hari Berjalan</div>' + U.hariHtml(r.Tgl_bertanya, r.Tgl_konfirmasi) + '</div></div>' +
      grup('Bea Cukai', 'bg-[#1E3A8A] text-white', dl('User BC', dash(r.Nama_user_bc)) + dl('Tgl bertanya', dash(U.tglPendek(r.Tgl_bertanya))) + dl('No PIB', dash(r.No_PIB), 1) + dl('Tgl PIB', dash(U.tglPendek(r.Tgl_PIB))) + dl('No item', dash(r.No_item)) + dl('Tipe', dash(r.tipe), 1) + dl('HS sementara', dash(r.HS_sementara), 1) + dl('Lain2', r.Lain2 ? U.linkify(r.Lain2) : '-') + dl('Link Caterpillar', tautan(r.url_caterpillar, 'Link Cat', 'text-amber-800'))) +
      grup('Hasil', 'bg-slate-800 text-white', dl('Pendapat klasifikasi', pil(r.Pendapat_klasifikasi)) + dl('HS penetapan', dash(r.HS_penetapan), 1) + dl('SPTNP', tautan(r.SPTNP, 'Link SPTNP'))) +
      grup('Trakindo', 'bg-yellow-300 text-slate-900', dl('Tgl konfirmasi', dash(U.tglPendek(r.Tgl_konfirmasi))) + dl('User TR', dash(r.Nama_user_tr)) + dl('PN', dash(r.PN), 1) + dl('Description', dash(r.DESCRIPTION)) + dl('HS validasi', dash(r.HS_Validasi), 1) + dl('Penjelasan', dash(r.PENJELASAN))) + '</div>' });
  }
  function formBC(r) {
    r = r || {}; var baru = !r.No_urut_brg;
    U.modal({
      judul: baru ? 'Buat Pertanyaan Barang' : 'Edit Data Barang No. ' + r.No_urut_brg, simpan: baru ? 'Simpan Pertanyaan' : 'Simpan Perubahan',
      isi: '<div class="grid md:grid-cols-2 gap-4"><input type="hidden" name="No_urut_brg" value="' + esc(r.No_urut_brg || '') + '">' +
        fld('No PIB', 'No_PIB', r.No_PIB, { mono: 1, mode: 'numeric' }) + fld('Tgl PIB', 'Tgl_PIB', U.tglIso(r.Tgl_PIB) === '-' ? '' : U.tglIso(r.Tgl_PIB), { tipe: 'date' }) + fld('No Item', 'No_item', r.No_item, { mode: 'numeric', maks: 10 }) + fld('Tipe / Part Number', 'tipe', r.tipe, { mono: 1 }) +
        fld('Uraian Barang', 'Uraian_barang', r.Uraian_barang, { area: 1, lebar: 1, wajib: 1, ph: 'Contoh: SEAL KIT HYDRAULIC CYLINDER' }) + fld('HS Sementara', 'HS_sementara', r.HS_sementara, { mono: 1, wajib: 1, mode: 'decimal', bantu: 'Angka dan titik, mis. 4016.93.90' }) + fld('HS Penetapan', 'HS_penetapan', r.HS_penetapan, { mono: 1, mode: 'decimal' }) +
        fld('Lain2', 'Lain2', r.Lain2, { area: 1, lebar: 1, baris: 2, maks: 1000, bantu: 'Catatan bebas; boleh berisi tautan (mis. hasil analisis AI).' }) + fld('Link Caterpillar', 'url_caterpillar', r.url_caterpillar, { lebar: 1, maks: 500, ph: 'https://…' }) + fld('Link / Nomor SPTNP', 'SPTNP', r.SPTNP, { lebar: 1, maks: 500 }) + '</div>',
      onSubmit: function (f) {
        var p = {}; ['No_urut_brg', 'No_PIB', 'Tgl_PIB', 'No_item', 'tipe', 'Uraian_barang', 'HS_sementara', 'HS_penetapan', 'Lain2', 'url_caterpillar', 'SPTNP'].forEach(function (k) { p[k] = f.elements[k].value.trim(); });
        if (!p.Uraian_barang) { f.elements.Uraian_barang.focus(); throw new Error('Uraian barang wajib diisi.'); }
        if (!p.HS_sementara) { f.elements.HS_sementara.focus(); throw new Error('HS sementara wajib diisi.'); }
        return T('saveBarangBC', p, { sesudah: [['getTabel1Data', {}]] }).then(function (d) { U.toast(d.baru ? 'Pertanyaan No. ' + d.No_urut_brg + ' tersimpan.' : 'Perubahan tersimpan.', 'ok'); Router.muatUlang(); });
      }
    });
  }
  function formKonfirmasi(r) {
    var ringkas = '<div class="rounded-lg bg-slate-50 border border-subtle p-3 text-sm space-y-1"><div class="font-bold text-slate-900 break-words">No. ' + esc(r.No_urut_brg) + ' · ' + esc(r.Uraian_barang) + '</div><div class="text-slate-600">PIB ' + dash(r.No_PIB) + ' / item ' + dash(r.No_item) + ' · Tipe <span class="mono">' + dash(r.tipe) + '</span></div><div>HS sementara (BC): <span class="mono font-bold">' + dash(r.HS_sementara) + '</span></div></div>';
    U.modal({
      judul: 'Konfirmasi Trakindo — No. ' + r.No_urut_brg, simpan: 'Simpan Konfirmasi',
      isi: ringkas + '<div class="grid md:grid-cols-2 gap-4"><input type="hidden" name="No_urut_brg" value="' + esc(r.No_urut_brg) + '">' + fld('PN (Part Number)', 'PN', r.PN, { mono: 1, wajib: 1 }) + fld('HS Validasi', 'HS_Validasi', r.HS_Validasi, { mono: 1, wajib: 1, mode: 'decimal', bantu: 'Angka dan titik.' }) +
        fld('Description', 'DESCRIPTION', r.DESCRIPTION, { area: 1, lebar: 1, baris: 2 }) + fld('Penjelasan', 'PENJELASAN', r.PENJELASAN, { area: 1, lebar: 1, baris: 3, maks: 2000 }) + '</div>' +
        '<div class="rounded-lg border border-subtle p-3 flex items-center justify-between"><span class="text-sm font-semibold text-slate-700">Pendapat klasifikasi (otomatis)</span><span id="prevPendapat">' + pil(r.Pendapat_klasifikasi) + '</span></div>',
      onSubmit: function (f) {
        var p = { No_urut_brg: r.No_urut_brg }; ['PN', 'DESCRIPTION', 'HS_Validasi', 'PENJELASAN'].forEach(function (k) { p[k] = f.elements[k].value.trim(); });
        if (!p.PN) { f.elements.PN.focus(); throw new Error('PN wajib diisi.'); }
        if (!p.HS_Validasi) { f.elements.HS_Validasi.focus(); throw new Error('HS validasi wajib diisi.'); }
        return T('saveBarangTrakindo', p, { sesudah: [['getTabel1Data', {}]] }).then(function (d) { U.toast('Konfirmasi tersimpan (' + (d.pendapat || '-') + ').', 'ok'); Router.muatUlang(); });
      }
    });
    aktif = r;
  }

  /* ====================================================================== TABEL 2 */
  function kartuT2(r) {
    var h = U.hitungHari(r.Tgl_tanya, r.Tgl_jawaban), dijawab = !!r.isi_jawaban, role = Sesi.me.role;
    var tr = U.can.tr(role) ? '<button type="button" class="btn-secondary btn-sm" data-aksi="jawab" data-id="' + esc(r.No_urut_diskusi) + '">' + ic('pencil') + (dijawab ? 'Ubah Jawaban' : 'Jawab') + '</button>' : '';
    if (tr && U.terkunciJawab(r, role)) tr = '<span class="text-xs text-slate-500">Jawaban terkunci (lebih dari ' + U.BATAS_UBAH_TR + ' hari). Hubungi admin untuk koreksi.</span>';
    return '<article class="card overflow-hidden"><header class="bg-slate-900 text-white px-4 py-3 flex items-center gap-3 flex-wrap"><span class="pill bg-brand text-white">Diskusi #' + esc(r.No_urut_diskusi) + '</span><span class="font-semibold min-w-0 break-words">Tanya oleh: ' + dash(r.Nama_user_bc) + '</span><span class="ml-auto mono text-slate-300">' + dash(U.tglIso(r.Tgl_tanya)) + '</span></header>' +
      '<div class="p-4 md:p-5 space-y-4"><div><div class="text-[11px] font-bold tracking-wide text-slate-500 uppercase mb-2">Pertanyaan (Bea Cukai Halim)</div><div class="rounded-lg bg-slate-50 border border-subtle p-3.5 text-slate-800">' + U.mediaHtml(r.isi_pertanyaan) + '</div></div>' +
      '<div class="border-t border-subtle pt-4"><div class="flex items-end justify-between gap-3 mb-2"><div class="text-[11px] font-bold tracking-wide text-amber-800 uppercase">Jawaban (PT Trakindo Utama' + (r.Nama_user_tr ? ' - ' + esc(r.Nama_user_tr) : '') + ')</div><div class="flex items-baseline gap-2 shrink-0">' + U.hariHtml(r.Tgl_tanya, r.Tgl_jawaban) + (dijawab ? '<span class="mono text-slate-500 text-xs">' + esc(U.tglIso(r.Tgl_jawaban)) + '</span>' : '') + '</div></div>' +
      (dijawab ? '<div class="rounded-lg bg-yellow-50 border border-yellow-300 p-3.5 text-slate-800">' + U.mediaHtml(r.isi_jawaban) + '</div>' : '<div class="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-3.5 text-slate-500 flex items-center gap-2">' + ic('clock') + 'Menunggu jawaban</div>') + (tr ? '<div class="mt-3 flex justify-end">' + tr + '</div>' : '') + '</div></div></article>';
  }
  function daftarT2() {
    var tampil = HST.tabel2.tampil || 20, lihat = ROWS2.slice(0, tampil);
    if (!ROWS2.length) return kosong('Belum ada diskusi.');
    return '<div class="space-y-4">' + lihat.map(kartuT2).join('') + '</div>' + (ROWS2.length > lihat.length ? tombolMuat('muat-lagi-t2', ROWS2.length - lihat.length) : '');
  }
  H.tabel2 = {
    judul: 'Tabel 2: Daftar Diskusi', muat: function () { return [['getTabel2Data', {}]]; },
    render: function () {
      return Q('getTabel2Data', {}).then(function (d) {
        ROWS2 = d.rows; var tombol = (U.can.bc(Sesi.me.role) ? '<button type="button" class="btn-primary flex-1 md:flex-none" data-aksi="tanya-baru">' + ic('plus') + 'Ajukan Pertanyaan Baru</button>' : '') + BTN_SEGARKAN;
        return kepala('Daftar Diskusi & Tanya Jawab', d.total + ' diskusi', 'Bea Cukai mengirim pertanyaan | PT Trakindo Utama memberikan jawaban', tombol) + '<div id="daftarT2">' + daftarT2() + '</div>';
      });
    }
  };
  function unggahFoto(tujuan, target) {
    return '<div class="flex items-center gap-3 flex-wrap"><button type="button" class="btn-secondary btn-sm" data-aksi="pilih-foto">' + ic('image-plus') + 'Unggah foto</button><input type="file" accept="image/*" class="hidden" data-unggah data-tujuan="' + tujuan + '" data-target="' + target + '"><span class="text-xs text-slate-500" data-status>JPG/PNG/WebP, dikompres otomatis.</span></div>';
  }
  function formDiskusi(jawab, r) {
    var nama = jawab ? 'isi_jawaban' : 'isi_pertanyaan';
    U.modal({
      judul: jawab ? 'Jawab Diskusi #' + r.No_urut_diskusi : 'Ajukan Pertanyaan Baru', simpan: jawab ? 'Kirim Jawaban' : 'Kirim Pertanyaan',
      isi: (jawab ? '<div class="rounded-lg bg-slate-50 border border-subtle p-3 text-sm max-h-40 overflow-y-auto">' + U.mediaHtml(r.isi_pertanyaan) + '</div>' : '') +
        fld(jawab ? 'Jawaban' : 'Pertanyaan', nama, jawab ? r.isi_jawaban : '', { area: 1, baris: 6, maks: 4000, wajib: 1, ph: jawab ? 'Tulis jawaban…' : 'Tulis pertanyaan. Sertakan nomor barang bila perlu.' }) + unggahFoto('diskusi', nama) +
        '<p class="text-xs text-slate-500">Tempel tautan <b>YouTube</b>, foto, atau halaman web di dalam teks; video dan foto akan tampil sebagai pratinjau.</p>',
      onSubmit: function (f) {
        var isi = f.elements[nama].value.trim(); if (!isi) { f.elements[nama].focus(); throw new Error((jawab ? 'Jawaban' : 'Pertanyaan') + ' wajib diisi.'); }
        var sesudah = [['getTabel2Data', {}]];
        return (jawab ? T('saveDiskusiTrakindo', { No_urut_diskusi: r.No_urut_diskusi, isi_jawaban: isi }, { sesudah: sesudah }) : T('saveDiskusiBC', { isi_pertanyaan: isi }, { sesudah: sesudah })).then(function () { U.toast(jawab ? 'Jawaban terkirim.' : 'Pertanyaan terkirim.', 'ok'); Router.muatUlang(); });
      }
    });
  }

  /* ====================================================================== KELOLA PENGGUNA */
  var NAMA_ROLE = { super_user: 'Admin', bea_cukai: 'Bea Cukai', trakindo: 'Trakindo', guest: 'Tamu' };
  function selRole(u) { return '<select class="field !min-h-[40px] py-1" data-aksi="ubah-role" data-email="' + esc(u.Email) + '" aria-label="Peran ' + esc(u.NamaLengkap) + '">' + Object.keys(NAMA_ROLE).map(function (k) { return '<option value="' + k + '"' + (u.Role === k ? ' selected' : '') + '>' + NAMA_ROLE[k] + '</option>'; }).join('') + '</select>'; }
  function sakelar(u) { var on = u.Status === 'Aktif'; return '<div class="flex items-center gap-2"><button type="button" role="switch" aria-checked="' + on + '" class="sw" data-aksi="toggle-status" data-email="' + esc(u.Email) + '" aria-label="Status ' + esc(u.NamaLengkap) + '"></button><span class="text-sm font-semibold ' + (on ? 'text-emerald-700' : 'text-slate-500') + '">' + u.Status + '</span></div>'; }
  function daftarUser() {
    var c = HST.pengguna.cari.trim().toLowerCase(), rows = USERS.filter(function (u) { return !c || (u.NamaLengkap + ' ' + u.Email + ' ' + u.AsalKantor).toLowerCase().indexOf(c) >= 0; });
    if (!rows.length) return kosong('Tidak ada pengguna.');
    var baru = function (u) { return u.baru ? ' <span class="pill-warn">Baru</span>' : ''; };
    if (U.mobile()) return '<div class="space-y-3">' + rows.map(function (u) { return '<article class="card p-4 space-y-3"><div><div class="font-bold text-slate-900">' + esc(u.NamaLengkap) + baru(u) + '</div><div class="text-sm text-slate-600 break-all">' + esc(u.Email) + '</div><div class="text-sm text-slate-500">' + esc(u.AsalKantor) + '</div></div><div class="grid grid-cols-2 gap-3 items-center"><div><div class="lbl">Peran</div>' + selRole(u) + '</div><div><div class="lbl">Status</div>' + sakelar(u) + '</div></div><div class="text-xs text-slate-500">Daftar ' + esc(U.tglIso(u.CreatedAt)) + ' · Login terakhir ' + esc(U.tglIso(u.LastLogin)) + '</div></article>'; }).join('') + '</div>';
    return '<div class="card overflow-hidden"><div class="overflow-x-auto"><table class="tbl tbl-plain"><thead><tr><th class="h-hasil">Nama</th><th class="h-hasil">Email</th><th class="h-hasil">Asal Kantor</th><th class="h-hasil">Peran</th><th class="h-hasil">Status</th><th class="h-hasil">Tgl Daftar</th><th class="h-hasil">Login Terakhir</th></tr></thead><tbody>' +
      rows.map(function (u) { return '<tr><td class="font-semibold whitespace-nowrap">' + esc(u.NamaLengkap) + baru(u) + '</td><td class="break-all">' + esc(u.Email) + '</td><td class="whitespace-nowrap">' + esc(u.AsalKantor) + '</td><td class="min-w-[9rem]">' + selRole(u) + '</td><td>' + sakelar(u) + '</td><td class="whitespace-nowrap">' + esc(U.tglIso(u.CreatedAt)) + '</td><td class="whitespace-nowrap">' + esc(U.tglIso(u.LastLogin)) + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  }
  H.pengguna = {
    judul: 'Kelola Pengguna', hanyaAdmin: true, muat: function () { return [['getUsers', {}]]; },
    render: function () {
      return Q('getUsers', {}).then(function (d) {
        USERS = d.rows; var nb = USERS.filter(function (u) { return u.baru; }).length;
        return kepala('Kelola Pengguna', d.total + ' pengguna', nb ? nb + ' pendaftar baru berstatus Tamu menunggu penetapan peran' : 'Atur peran dan status akun pengguna', BTN_CACHE + BTN_SEGARKAN) +
          '<div class="relative mb-4"><span class="absolute left-3 top-3 text-slate-400">' + ic('search') + '</span><input id="cariUser" type="search" class="field pl-10" placeholder="Cari nama, email, kantor…" value="' + esc(HST.pengguna.cari) + '" aria-label="Cari pengguna"></div><div id="daftarUser">' + daftarUser() + '</div>';
      });
    }
  };

  /* ====================================================================== KELOLA PENGUMUMAN */
  var IKON_TIPE = { video: 'video', foto: 'image', teks: 'type', tautan: 'link' };
  function daftarPeng() {
    if (!PENG.length) return kosong('Belum ada pengumuman. Klik "Tambah Pengumuman".');
    return '<div class="space-y-3">' + PENG.map(function (r, i) {
      var on = r.Aktif === 'Ya', isi = (r.Tipe === 'foto' || (r.Tipe === 'tautan' && r.sampul)) ? '<img loading="lazy" alt="" class="w-16 h-12 object-cover rounded border border-subtle" src="' + esc(U.srcFoto(r.Tipe === 'foto' ? r.Isi : r.sampul)) + '">' : '';
      return '<article class="card p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-3"><div class="flex items-center gap-3 min-w-0 flex-1"><span class="pill-gray shrink-0">' + ic(IKON_TIPE[r.Tipe]) + esc(r.Tipe) + '</span>' + isi + '<div class="min-w-0"><div class="font-bold text-slate-900 break-words">' + esc(r.Judul || '(tanpa judul)') + '</div><div class="text-sm text-slate-600 line-clamp-2 break-all">' + esc(r.Isi) + '</div></div></div>' +
        '<div class="flex items-center gap-2 flex-wrap md:shrink-0"><button type="button" role="switch" aria-checked="' + on + '" class="sw" data-aksi="aktif-peng" data-id="' + r.ID + '" aria-label="Tampilkan ' + esc(r.Judul || 'pengumuman') + '"></button><span class="text-sm font-semibold w-20 ' + (on ? 'text-emerald-700' : 'text-slate-500') + '">' + (on ? 'Tampil' : 'Disembunyikan') + '</span>' +
        '<button type="button" class="btn-secondary btn-sm !px-2.5" data-aksi="naik-peng" data-id="' + r.ID + '" aria-label="Naikkan urutan"' + (i === 0 ? ' disabled' : '') + '>' + ic('arrow-up') + '</button><button type="button" class="btn-secondary btn-sm !px-2.5" data-aksi="turun-peng" data-id="' + r.ID + '" aria-label="Turunkan urutan"' + (i === PENG.length - 1 ? ' disabled' : '') + '>' + ic('arrow-down') + '</button>' +
        '<button type="button" class="btn-secondary btn-sm" data-aksi="edit-peng" data-id="' + r.ID + '">' + ic('pencil') + 'Edit</button><button type="button" class="btn-danger btn-sm !px-2.5" data-aksi="hapus-peng" data-id="' + r.ID + '" aria-label="Hapus">' + ic('trash-2') + '</button></div></article>';
    }).join('') + '</div>';
  }
  H['pengumuman-admin'] = {
    judul: 'Kelola Pengumuman', hanyaAdmin: true, muat: function () { return [['getPengumumanAdmin', {}]]; },
    render: function () {
      return Q('getPengumumanAdmin', {}).then(function (d) {
        PENG = d.rows;
        return kepala('Kelola Pengumuman', PENG.length + ' item', 'Video YouTube, foto kegiatan, dan tata tertib di halaman depan', '<button type="button" class="btn-primary flex-1 md:flex-none" data-aksi="tambah-peng">' + ic('plus') + 'Tambah Pengumuman</button>' + BTN_CACHE + BTN_SEGARKAN) + daftarPeng();
      });
    }
  };
  function simpanPeng(r, patch, pesan) {
    var p = { ID: r.ID, Tipe: r.Tipe, Isi: r.Isi, Judul: r.Judul, Urutan: r.Urutan, Aktif: r.Aktif, Ket: r.ket || '', Sampul: r.sampul || '' }; Object.keys(patch).forEach(function (k) { p[k] = patch[k]; });
    return T('savePengumuman', p, { sesudah: [['getPengumumanAdmin', {}]] }).then(function () { if (pesan) U.toast(pesan, 'ok'); Router.muatUlang(); }, function (er) { U.toast(er.message, 'err'); });
  }
  function formPeng(r) {
    r = r || { Tipe: 'video', Aktif: 'Ya' }; var baru = !r.ID;
    var petunjuk = { tautan: 'Tempel tautan lengkap (Instagram, TikTok, Facebook, X, WhatsApp, Google Drive, berita, atau situs lain). Judul wajib diisi.', video: 'Tempel tautan YouTube (youtube.com/watch?v=…, youtu.be/…, atau /shorts/…).', foto: 'Tempel URL foto atau unggah dari perangkat.', teks: 'Satu butir per baris. Awali dengan "1." untuk daftar bernomor.' };
    U.modal({
      judul: baru ? 'Tambah Pengumuman' : 'Edit Pengumuman', simpan: 'Simpan',
      isi: '<div class="grid md:grid-cols-2 gap-4"><div><label class="lbl" for="pTipe">Tipe</label><select id="pTipe" name="Tipe" class="field"><option value="video">Video YouTube</option><option value="foto">Foto</option><option value="teks">Teks (Tata Tertib)</option><option value="tautan">Tautan (media sosial / lainnya)</option></select></div>' + fld('Judul / Keterangan', 'Judul', r.Judul, { maks: 150 }) +
        '<div class="md:col-span-2"><label class="lbl" for="f_Isi">Isi <span class="text-red-600">*</span></label><textarea id="f_Isi" name="Isi" class="field" rows="5" maxlength="5000">' + esc(r.Isi || '') + '</textarea><p class="text-xs text-slate-500 mt-1" id="pBantu">' + petunjuk[r.Tipe] + '</p><div id="pUnggah" class="mt-2 ' + (r.Tipe === 'foto' ? '' : 'hidden') + '">' + unggahFoto('pengumuman', 'Isi') + '</div></div>' +
        '<div id="pTautan" class="md:col-span-2 space-y-4 ' + (r.Tipe === 'tautan' ? '' : 'hidden') + '">' + fld('Keterangan singkat (opsional)', 'Ket', r.ket, { area: 1, baris: 2, maks: 200 }) + fld('Foto sampul (opsional)', 'Sampul', r.sampul, { maks: 500, ph: 'https://… atau unggah di bawah', bantu: 'Bila kosong, kartu memakai ikon platform.' }) + unggahFoto('pengumuman', 'Sampul') + '</div>' +
        '<div class="md:col-span-2 flex items-center gap-3"><button type="button" role="switch" aria-checked="' + (r.Aktif === 'Ya') + '" class="sw" id="pAktif" aria-label="Tampilkan di halaman depan"></button><span class="text-sm font-semibold text-slate-700">Tampilkan di halaman depan</span></div></div>',
      onSubmit: function (f) {
        var isi = f.elements.Isi.value.trim(); if (!isi) { f.elements.Isi.focus(); throw new Error('Isi wajib diisi.'); }
        var p = { ID: r.ID || 0, Tipe: f.elements.Tipe.value, Judul: f.elements.Judul.value.trim(), Isi: isi, Aktif: $('#pAktif').getAttribute('aria-checked') === 'true' ? 'Ya' : 'Tidak', Ket: f.elements.Ket ? f.elements.Ket.value.trim() : '', Sampul: f.elements.Sampul ? f.elements.Sampul.value.trim() : '' }; if (r.Urutan !== undefined) p.Urutan = r.Urutan;
        return T('savePengumuman', p, { sesudah: [['getPengumumanAdmin', {}]] }).then(function () { U.toast('Pengumuman tersimpan.', 'ok'); Router.muatUlang(); });
      }
    });
    $('#pTipe').value = r.Tipe; aktif = { petunjuk: petunjuk };
  }

  /* ====================================================================== AKSI & PERUBAHAN */
  function cari(arr, kunci, id) { return arr.filter(function (x) { return String(x[kunci]) === String(id); })[0]; }
  function segarkan(a) { return Data.segarkan(a, {}).then(function () { Router.muatUlang(); U.toast('Data diperbarui.', 'ok'); }, function (er) { U.toast(er.message, 'err'); }); }
  H._aksi = function (a, el) {
    var id = el.getAttribute('data-id');
    switch (a) {
      case 'buat-bc': formBC(); break;
      case 'edit-bc': formBC(cariBarang(id)); break;
      case 'konfirmasi': var rk = cariBarang(id); if (U.terkunciTr(rk, Sesi.me.role)) { U.toast('Konfirmasi sudah terkunci (lebih dari ' + U.BATAS_UBAH_TR + ' hari).', 'err'); break; } formKonfirmasi(rk); break;
      case 'detail-t1': detailT1(cariBarang(id)); break;
      case 'detail-kartu': var d = el.nextElementSibling, buka = d.classList.toggle('hidden') === false; el.setAttribute('aria-expanded', String(buka)); el.innerHTML = '<span>' + (buka ? 'Sembunyikan detail' : 'Lihat detail') + '</span>' + ic(buka ? 'chevron-up' : 'chevron-down'); break;
      case 'muat-lagi-t1': HST.tabel1.tampil = (HST.tabel1.tampil || (U.mobile() ? 20 : 100)) + (U.mobile() ? 20 : 100); $('#daftarT1').innerHTML = daftarT1(); break;
      case 'muat-lagi-t2': HST.tabel2.tampil = (HST.tabel2.tampil || 20) + 20; $('#daftarT2').innerHTML = daftarT2(); break;
      case 'segarkan': var c = Router.cur.id; segarkan({ tabel1: 'getTabel1Data', tabel2: 'getTabel2Data', pengguna: 'getUsers', 'pengumuman-admin': 'getPengumumanAdmin' }[c]); break;
      case 'bersih-cache':
        if (Sesi.me.role !== 'super_user') break;
        U.konfirmasi('Bersihkan cache seluruh aplikasi? Data di Sheets tidak dihapus dan tidak ada pengguna yang keluar. Semua pengguna akan memuat data terbaru pada akses berikutnya.', 'Bersihkan').then(function (y) {
          if (!y) return; el.disabled = true;
          T('bersihkanCacheAdmin', {}).then(function () { Data.hapusSemua(); U.toast('Cache dibersihkan. Memuat data terbaru…', 'ok'); Router.muatUlang(); }, function (er) { U.toast(er.message, 'err'); }).then(function () { el.disabled = false; });
        }); break;
      case 'tanya-baru': formDiskusi(false); break;
      case 'jawab': formDiskusi(true, cari(ROWS2, 'No_urut_diskusi', id)); break;
      case 'pilih-foto': el.parentElement.querySelector('[data-unggah]').click(); break;
      case 'toggle-status':
        var u = cari(USERS, 'Email', el.getAttribute('data-email')), baru = u.Status === 'Aktif' ? 'Nonaktif' : 'Aktif';
        (baru === 'Nonaktif' ? U.konfirmasi('Nonaktifkan akun ' + u.NamaLengkap + '? Pengguna tidak akan bisa masuk.', 'Nonaktifkan', true) : Promise.resolve(true)).then(function (y) {
          if (!y) return; T('setStatusUser', { email: u.Email, status: baru }, { sesudah: [['getUsers', {}]] }).then(function () { U.toast(u.NamaLengkap + ' sekarang ' + baru + '.', 'ok'); Router.muatUlang(); }, function (er) { U.toast(er.message, 'err'); Router.muatUlang(); });
        }); break;
      case 'tambah-peng': formPeng(); break;
      case 'edit-peng': formPeng(cari(PENG, 'ID', id)); break;
      case 'aktif-peng': var r = cari(PENG, 'ID', id); simpanPeng(r, { Aktif: r.Aktif === 'Ya' ? 'Tidak' : 'Ya' }, r.Aktif === 'Ya' ? 'Disembunyikan dari halaman depan.' : 'Ditampilkan di halaman depan.'); break;
      case 'naik-peng': case 'turun-peng':
        var i = PENG.indexOf(cari(PENG, 'ID', id)), t = PENG[a === 'naik-peng' ? i - 1 : i + 1]; if (!t) break;
        simpanPeng(PENG[i], { Urutan: a === 'naik-peng' ? t.Urutan - 0.5 : t.Urutan + 0.5 }); break;
      case 'hapus-peng': var h = cari(PENG, 'ID', id); U.konfirmasi('Hapus pengumuman "' + (h.Judul || h.Isi.slice(0, 40)) + '" secara permanen?', 'Hapus', true).then(function (y) { if (y) T('deletePengumuman', { ID: h.ID }, { sesudah: [['getPengumumanAdmin', {}]] }).then(function () { U.toast('Pengumuman dihapus.', 'ok'); Router.muatUlang(); }, function (er) { U.toast(er.message, 'err'); }); }); break;
    }
    if (el.id === 'pAktif') el.setAttribute('aria-checked', String(el.getAttribute('aria-checked') !== 'true'));
  };
  document.addEventListener('click', function (e) { var s = e.target.closest('#pAktif'); if (s) s.setAttribute('aria-checked', String(s.getAttribute('aria-checked') !== 'true')); });

  H._ubah = function (ev, t) {
    if (t.id === 'cariT1' && ev === 'input') { HST.tabel1.cari = t.value; HST.tabel1.tampil = 0; clearTimeout(H._tc); H._tc = setTimeout(function () { var d = $('#daftarT1'); if (d) d.innerHTML = daftarT1(); }, 150); }
    else if (t.id === 'filterT1' && ev === 'change') { HST.tabel1.filter = t.value; HST.tabel1.tampil = 0; $('#daftarT1').innerHTML = daftarT1(); }
    else if (t.id === 'cariUser' && ev === 'input') { HST.pengguna.cari = t.value; clearTimeout(H._tc); H._tc = setTimeout(function () { var d = $('#daftarUser'); if (d) d.innerHTML = daftarUser(); }, 150); }
    else if (t.getAttribute && t.getAttribute('data-aksi') === 'ubah-role' && ev === 'change') {
      var u = cari(USERS, 'Email', t.getAttribute('data-email')), role = t.value;
      T('setRoleUser', { email: u.Email, role: role }, { sesudah: [['getUsers', {}]] }).then(function () { U.toast('Peran ' + u.NamaLengkap + ' → ' + NAMA_ROLE[role] + '.', 'ok'); Router.muatUlang(); }, function (er) { U.toast(er.message, 'err'); t.value = u.Role; });
    }
    else if (t.name === 'HS_Validasi' && ev === 'input' && aktif && $('#prevPendapat')) {
      var a = String(aktif.HS_sementara || '').replace(/\D/g, ''), b = t.value.replace(/\D/g, ''); $('#prevPendapat').innerHTML = pil(a && b ? (a === b ? 'SAMA' : 'BERBEDA') : '');
    }
    else if (t.id === 'pTipe' && ev === 'change') { var ph = aktif && aktif.petunjuk; if (ph) $('#pBantu').textContent = ph[t.value]; $('#pUnggah').classList.toggle('hidden', t.value !== 'foto'); $('#pTautan').classList.toggle('hidden', t.value !== 'tautan'); }
    else if (t.hasAttribute && t.hasAttribute('data-unggah') && ev === 'change' && t.files && t.files[0]) {
      var st = t.parentElement.querySelector('[data-status]'), f = t.form, tg = f.elements[t.getAttribute('data-target')], berkas = t.files[0]; t.value = '';
      st.textContent = 'Mengompres foto…'; st.className = 'text-xs text-slate-500';
      U.kompresFoto(berkas).then(function (x) { st.textContent = 'Mengunggah (' + Math.round(x.ukuran / 1024) + ' KB)…'; return T('uploadFoto', { tujuan: t.getAttribute('data-tujuan'), mime: x.mime, base64: x.base64 }); }).then(function (d) {
        tg.value = tg.tagName === 'INPUT' ? d.url : (tg.value.trim() ? tg.value.replace(/\s+$/, '') + '\n' : '') + d.url; st.textContent = 'Foto terunggah ✓ tautan ditambahkan.'; st.className = 'text-xs text-emerald-700 font-semibold';
      }).catch(function (er) { st.textContent = er.message; st.className = 'text-xs text-red-700 font-semibold'; });
    }
  };
})();
