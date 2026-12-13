/* dev.js: halaman khusus donatjs-dev di atas kit (kit tidak diubah).
   ?jasa/daftar/1   layanan developer, terbuka tanpa login
   ?proyek/daftar/1 daftar proyek; ?proyek/buka/<id> rincian, tombol alur, dan tugas
   Tombol hanya pembatas tampilan; hak akses sebenarnya diperiksa di index.js. */
(function() {
    var e = function(v) { return ui.esc(v); };
    var saya = function() { return (auth.session() && auth.akun()) || null; };
    var orang = function(id) { var r = ui.rec('pengguna', id); return r ? r.nama : ''; };
    var badge = function(s) { return ui.badge(s, ui.warna(s)); };
    var tombol = function(teks, ikon, aksi, jenis) { return ui.btn(teks, ikon, aksi, true, jenis || 'Info'); };
    var isi = function(judul, sub, badan) { d.gebi('content').innerHTML = ui.panel(ui.head(judul, sub), badan); ui.gambar(); };
    var developer = function() { return ui.baris('pengguna').filter(function(r) { return r.peran === 'developer' && r.status !== 'Nonaktif'; }); };
    var tautanProfil = function(id) {
        var r = ui.rec('pengguna', id); if (!r) { return ''; }
        return r.profil === 'Publik' ? '<a href="?auth/publik/' + e(r.slug) + '">' + e(r.nama) + '</a>' : e(r.nama);
    };

    var kolom = function(label, nama, tipe, extra, nilai) {
        var id = 'pr-' + nama, atr = ' class="input" id="' + id + '" name="' + nama + '" ' + (extra || '');
        var masuk = tipe === 'textarea' ? '<textarea rows="5"' + atr + '>' + e(nilai || '') + '</textarea>'
            : tipe === 'select' ? '<select' + atr + '>' + nilai + '</select>'
            : '<input type="' + tipe + '"' + atr + ' value="' + e(nilai || '') + '">';
        return '<div class="au-field"><label for="' + id + '">' + label + '</label>' + masuk + '</div>';
    };
    var pilihDeveloper = function(terpilih, kosong) {
        return (kosong ? '<option value="0">' + kosong + '</option>' : '') + developer().map(function(r) {
            return '<option value="' + r.id + '"' + (r.id == terpilih ? ' selected' : '') + '>' + e(r.nama) + '</option>';
        }).join('');
    };
    var panel = function(judul, badan, kirim) {
        d.sidePanel(judul, '<form id="pr-form">' + badan + '<div class="aksi-bar"><button type="submit" class="' + css.button + '" data-action="Update">Simpan</button>' + tombol('Batal', 'x', 'd.closePanel()', 'Cancel') + '</div></form>');
        d.gebi('pr-form').onsubmit = function(ev) {
            ev.preventDefault();
            var o = {}; new FormData(ev.target).forEach(function(v, k) { o[k] = String(v).trim(); });
            kirim(o);
        };
        ui.gambar();
    };
    // kirim aksi ke server lalu gambar ulang halaman; galat ditampilkan apa adanya
    var lakukan = function(mod, data, pesan, sesudah) {
        return proApi(mod, data).then(function(j) { d.closePanel(); d.info(pesan); if (sesudah) { sesudah(j); } else { url(); } })
            .catch(function(x) { d.info(x.message); });
    };

    // pesan.js (kit) meminta dua fungsi dari lms.js; disediakan di sini agar modul kursus tidak perlu dimuat
    window.lms = {
        view: { halaman: function(judul, sub, badan) { d.gebi('content').innerHTML = ui.panel(ui.head(e(judul), e(sub || '')), badan, window.menu ? menu.subnav() : ''); ui.tabsFit(); ui.gambar(); } },
        model: { tulis: function(tb, mod, id, data, sesudah) { auth.tulis(function() { d.service.req({ t: tb, mod: mod, id: id, data: data }, sesudah || function() {}); }); } }
    };

    window.jasa = { controller: { daftar: function() {
        var me = saya();
        var kartu = ui.baris('layanan').filter(function(x) { return x.status === 'Aktif' && (ui.rec('pengguna', x.pengguna_id) || {}).profil === 'Publik'; }).map(function(x) {
            var aksi = !me ? tombol('Masuk untuk memesan', 'next', "navigate('auth/login/1')")
                : me.peran === 'client' ? tombol('Ajukan proyek', 'plus', 'proyek.controller.ajukan(' + Number(x.pengguna_id) + ')', 'Add') : '';
            return '<div class="shadow"><h3>' + e(x.nama) + '</h3><p>Mulai ' + ui.uang(x.harga) + ' &middot; ' + tautanProfil(x.pengguna_id) + '</p>' +
                '<p style="margin:8px 0;white-space:pre-line">' + e(x.deskripsi) + '</p><div class="aksi-bar">' + aksi + '</div></div>';
        }).join('');
        isi('Jasa', 'Layanan kustom aplikasi web', kartu || '<p>Belum ada layanan yang dipublikasikan.</p>');
    } } };

    window.proyek = { controller: {
        daftar: function() {
            var me = saya(); if (!me) { navigate('auth/login/1'); return; }
            var rows = ui.baris('proyek').slice().reverse();
            var kartu = rows.map(function(p) {
                return '<div class="shadow" style="cursor:pointer" onclick="navigate(\'proyek/buka/' + Number(p.id) + '\')"><h3>' + e(p.nama) + ' ' + badge(p.status) + '</h3>' +
                    '<p>Client: ' + e(orang(p.client_id)) + ' &middot; Developer: ' + e(orang(p.developer_id) || 'belum ditentukan') +
                    ' &middot; ' + (p.nilai ? 'Nilai ' + ui.uang(p.nilai) : 'Anggaran ' + ui.uang(p.anggaran)) + '</p></div>';
            }).join('');
            var baru = me.peran === 'client' ? '<div class="aksi-bar">' + tombol('Ajukan proyek', 'plus', 'proyek.controller.ajukan(0)', 'Add') + '</div>' : '';
            isi('Proyek', rows.length + ' proyek', baru + (kartu || '<p>Belum ada proyek.</p>'));
        },

        buka: function(id) {
            var me = saya(); if (!me) { navigate('auth/login/1'); return; }
            var p = ui.rec('proyek', id); if (!p) { navigate('proyek/daftar/1'); return; }
            var admin = me.peran === 'admin', klien = admin || p.client_id === me.id, kerja = admin || p.developer_id === me.id;
            var awal = p.status === 'Diajukan' || p.status === 'Ditawar', tutup = p.status === 'Selesai' || p.status === 'Batal';
            var n = Number(p.id), st = function(teks, ikon, s, jenis) { return tombol(teks, ikon, "proyek.controller.status(" + n + ",'" + s + "')", jenis); };
            var aksi = [tombol('Kembali', 'prev', "navigate('proyek/daftar/1')")];
            if (admin && awal) { aksi.push(tombol('Tugaskan developer', 'pen', 'proyek.controller.tugaskan(' + n + ')')); }
            if (kerja && awal && p.developer_id) {
                aksi.push(tombol(p.nilai ? 'Ubah penawaran' : 'Kirim penawaran', 'pen', 'proyek.controller.tawar(' + n + ')', 'Add'));
                aksi.push(tombol('Lepas proyek', 'x', 'proyek.controller.lepas(' + n + ')', 'Cancel'));
            }
            if (klien && p.status === 'Ditawar') { aksi.push(st('Setujui penawaran', 'check', 'Berjalan', 'Add'), st('Tolak penawaran', 'x', 'Diajukan', 'Cancel')); }
            if (kerja && p.status === 'Berjalan') { aksi.push(st('Serahkan untuk review', 'check', 'Review', 'Add')); }
            if (klien && p.status === 'Review') { aksi.push(st('Terima hasil', 'check', 'Selesai', 'Add'), st('Minta revisi', 'pen', 'Berjalan')); }
            if ((klien && awal) || (admin && !tutup)) { aksi.push(st('Batalkan', 'x', 'Batal', 'Delete')); }
            var lawan = p.client_id === me.id ? p.developer_id : p.client_id;
            if (lawan && lawan !== me.id && window.pesan) { aksi.push(tombol('Kirim pesan', 'next', "navigate('pesan/tulis/u" + Number(lawan) + "')")); }

            var rinci = '<div class="info-grid">' + [
                ['Status', badge(p.status)], ['Client', tautanProfil(p.client_id)], ['Developer', tautanProfil(p.developer_id) || 'Belum ditentukan'],
                ['Anggaran client', ui.uang(p.anggaran)], ['Nilai penawaran', p.nilai ? ui.uang(p.nilai) : '-'], ['Tenggat', e(ui.tgl(p.tenggat)) || '-'],
                ['Kebutuhan', '<span style="white-space:pre-line;overflow-wrap:anywhere">' + e(p.deskripsi) + '</span>']].map(function(x) { return '<div><small>' + x[0] + '</small><b>' + x[1] + '</b></div>'; }).join('') + '</div>';

            var tugas = ui.baris('tugas').filter(function(t) { return t.proyek_id == p.id; });
            var beres = tugas.filter(function(t) { return t.status === 'Selesai'; }).length;
            var baris = tugas.map(function(t) {
                var ubah = kerja && !tutup ? '<select class="input" aria-label="Status tugas" onchange="proyek.controller.tugasStatus(' + Number(t.id) + ',this.value)">' +
                    ['Baru', 'Dikerjakan', 'Selesai'].map(function(s) { return '<option' + (s === t.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select> ' +
                    tombol('Hapus', 'x', 'proyek.controller.tugasHapus(' + Number(t.id) + ')', 'Delete') : badge(t.status);
                return '<tr><td data-title="Tugas">' + e(t.nama) + '</td><td data-title="Tenggat">' + e(ui.tgl(t.tenggat)) + '</td><td data-title="Status">' + ubah + '</td></tr>';
            }).join('');
            var daftar = '<div class="shadow"><h3>Tugas (' + beres + '/' + tugas.length + ' selesai)</h3>' +
                (kerja && !tutup ? '<div class="aksi-bar">' + tombol('Tambah tugas', 'plus', 'proyek.controller.tugasBaru(' + n + ')', 'Add') + '</div>' : '') +
                (baris ? '<div class="gTable"><table class="table"><thead><tr><th>Tugas</th><th>Tenggat</th><th>Status</th></tr></thead><tbody>' + baris + '</tbody></table></div>' : '<p>Belum ada tugas.</p>') + '</div>';
            isi(e(p.nama), 'Proyek #' + n, '<div class="aksi-bar">' + aksi.join('') + '</div><div class="shadow">' + rinci + '</div>' + daftar);
        },

        ajukan: function(dev) {
            panel('Ajukan proyek', kolom('Nama proyek', 'nama', 'text', 'maxlength="100" required') +
                kolom('Kebutuhan', 'deskripsi', 'textarea', 'maxlength="3000" required') +
                kolom('Anggaran (Rp)', 'anggaran', 'number', 'min="0" step="1"') + kolom('Tenggat yang diharapkan', 'tenggat', 'date') +
                kolom('Developer', 'developer_id', 'select', '', pilihDeveloper(dev, 'Pilihkan oleh admin')),
                function(o) { lakukan('ajukan', o, 'Proyek diajukan', function(j) { navigate('proyek/buka/' + j.id); }); });
        },
        tugaskan: function(id) {
            var p = ui.rec('proyek', id);
            panel('Tugaskan developer', kolom('Developer', 'developer_id', 'select', 'required', pilihDeveloper(p.developer_id)),
                function(o) { lakukan('tugaskan', { id: id, developer_id: o.developer_id }, 'Developer ditugaskan'); });
        },
        tawar: function(id) {
            var p = ui.rec('proyek', id);
            panel('Penawaran', kolom('Nilai (Rp)', 'nilai', 'number', 'min="1" step="1" required', p.nilai || '') + kolom('Tenggat', 'tenggat', 'date', '', p.tenggat),
                function(o) { lakukan('tawar', { id: id, nilai: o.nilai, tenggat: o.tenggat }, 'Penawaran dikirim'); });
        },
        lepas: function(id) { if (window.confirm('Lepas proyek ini? Admin akan memilih developer lain.')) { lakukan('lepas', { id: id }, 'Proyek dilepas', function() { navigate('proyek/daftar/1'); }); } },
        status: function(id, s) {
            if (s === 'Batal' && !window.confirm('Batalkan proyek ini?')) { return; }
            lakukan('status', { id: id, status: s, nilai: ui.rec('proyek', id).nilai }, 'Status: ' + s);
        },
        tugasBaru: function(id) {
            panel('Tambah tugas', kolom('Tugas', 'nama', 'text', 'maxlength="200" required') + kolom('Tenggat', 'tenggat', 'date'),
                function(o) { lakukan('tugas_tambah', { proyek_id: id, nama: o.nama, tenggat: o.tenggat }, 'Tugas ditambahkan'); });
        },
        tugasStatus: function(id, s) { lakukan('tugas_status', { id: id, status: s }, 'Status tugas: ' + s); },
        tugasHapus: function(id) { if (window.confirm('Hapus tugas ini?')) { lakukan('tugas_hapus', { id: id }, 'Tugas dihapus'); } }
    } };

    document.addEventListener('DOMContentLoaded', function() {
        if (window.pesan) { pesan.model.siaran = function() { return false; }; }   // tidak ada siaran ke peserta kursus
        // "menunggu tindakan" di dashboard membuka halaman proyek, bukan tabel admin
        if (window.beranda) { beranda.controller.buka = function() { navigate('proyek/daftar/1'); }; }
        // profil publik developer: tombol ajukan proyek untuk client
        if (window.auth) {
            var publik = auth.controller.publik;
            auth.controller.publik = function(slug) {
                publik(slug);
                var me = saya(), s = String(slug || '').toLowerCase(), kartu = document.querySelector('.au-card');
                var r = developer().filter(function(x) { return x.slug === s && x.profil === 'Publik'; })[0];
                if (kartu && r && me && me.peran === 'client') {
                    kartu.insertAdjacentHTML('beforeend', '<div class="aksi-bar" style="margin-top:12px">' + tombol('Ajukan proyek', 'plus', 'proyek.controller.ajukan(' + Number(r.id) + ')', 'Add') + '</div>');
                    ui.gambar();
                }
            };
        }
    });
})();
