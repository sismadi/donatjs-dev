/* Konfigurasi Donat Dev (data saja). Dibaca kit DonatJS.
   Peran: admin, developer, client. Halaman Jasa dan Proyek ada di dev.js; halaman lain memakai kit. */
var appInfo = {
  "nama": "DonatJS Dev",
  "organisasi": "DonatJS Dev",
  "deskripsi": "Manajer proyek dan jasa kustom aplikasi web.",
  "prefix": "donatdev",
  "login": true,
  "kop": {"logo": "", "kota": "Jakarta", "alamat": ["dev.donat.id"]},
  "profil": {"nama": "Tamu", "jabatan": "", "peran": "Tamu", "unit": "Donat Dev", "email": "", "telepon": "", "bio": ""},
  "warna": {"Diajukan": "#e0a100", "Ditawar": "#e08a1e", "Berjalan": "#2b9fc9", "Review": "#5b6ee1", "Selesai": "#2e9e5b", "Batal": "#d64545", "Baru": "#8a8f98", "Dikerjakan": "#2b9fc9", "Aktif": "#2e9e5b", "Nonaktif": "#8a8f98", "Belum dibaca": "#e08a1e", "Dibaca": "#8a8f98"}
};

var appAkses = {
  "tb": "pengguna", "email": "email", "peran": "peran", "bawaan": "client", "admin": "admin",
  "bebas": ["beranda/beranda", "jasa/daftar"],
  "aturan": {
    "admin": {"menu": "*"},
    "developer": {"menu": ["beranda", "dashboard", "jasa", "proyek", "m_layanan-m_layanan", "pesan", "profil"],
      "milik": {"layanan": "pengguna_id"}},
    "client": {"menu": ["beranda", "dashboard", "jasa", "proyek", "pesan", "profil"],
      "lihat": {"proyek": "client_id"}}
  }
};

var profilPublik = {
  "slug": "slug", "status": "profil", "terbuka": "Publik", "tertutup": "Privat", "bio": "bio", "tampil": ["bio"], "peserta": "id",
  "pesan": "terima_pesan",
  "kontak": [
    {"k": "email_publik", "label": "Email kontak", "jenis": "email", "contoh": "nama@domain.com"},
    {"k": "telepon", "label": "Telepon / WhatsApp", "jenis": "telepon", "contoh": "0812 3456 7890"},
    {"k": "website", "label": "Website", "jenis": "url", "contoh": "https://situsanda.com"},
    {"k": "instagram", "label": "Instagram", "jenis": "sosial", "basis": "https://instagram.com/", "contoh": "username atau tautan"},
    {"k": "tiktok", "label": "TikTok", "jenis": "sosial", "basis": "https://tiktok.com/@", "contoh": "username atau tautan"}
  ],
  "rincian": {
    "developer": {"judul": "Layanan", "tb": "layanan", "fk": "pengguna_id", "saring": {"status": "Aktif"}, "kolom": ["nama", "harga", "deskripsi"]}
  }
};

var appModul = {
  "m_pengguna": {"tb": "pengguna", "judul": "Pengguna", "sub": "Akun dan peran (jadikan developer di sini)", "cols": ["nama", "email", "peran", "status"]},
  "m_layanan": {"tb": "layanan", "judul": "Layanan", "sub": "Tampil di halaman Jasa bila profil Anda Publik", "cols": ["pengguna_id", "nama", "harga", "status"]},
  "m_proyek": {"tb": "proyek", "judul": "Data Proyek", "sub": "Koreksi data oleh admin", "cols": ["nama", "client_id", "developer_id", "nilai", "status"], "alur": ["Diajukan", "Ditawar", "Berjalan", "Review", "Selesai"]}
};

var appHitung = {};
var appCetak = {};

var appLaporan = {
  "rekap": {"judul": "Proyek per Developer", "sub": "Chip memilih status", "tb": "proyek", "per": "developer_id", "kolom": [["Jumlah"]], "chip": "status"}
};

var appBeranda = {
  "istilah": "Proyek", "tunggu": "Diajukan", "tungguTeks": "menunggu penawaran",
  "slides": [],
  "kpi": [{"nama": "Proyek", "icon": "buku", "tb": "proyek"}],
  "kpi2": [],
  "bar": {"judul": "Nilai per Proyek", "tb": "proyek", "per": "nama", "jumlah": "nilai", "bagi": 1, "satuan": "rupiah"},
  "terbaru": {"tb": "proyek", "tgl": "tgl", "kolom": ["tgl", "nama", "status"]},
  "alur": {"judul": "Dari kebutuhan ke aplikasi", "teks": "Ajukan kebutuhan, terima penawaran, pantau pengerjaan, setujui hasil.",
    "langkah": [["Ajukan", "Tulis kebutuhan aplikasi Anda."], ["Tawar", "Developer mengirim nilai dan tenggat."], ["Kerjakan", "Pantau tugas sampai review."], ["Selesai", "Setujui hasil atau minta revisi."]]},
  "peran": {
    "tamu": {"slides": [{"kelas": "v0", "art": "edu", "judul": "Jasa kustom aplikasi web", "teks": "Pilih layanan, ajukan kebutuhan, pantau pengerjaannya.", "tombol": [["Lihat Jasa", "jasa"]]}],
      "kpi": [{"nama": "Layanan", "icon": "buku", "tb": "layanan"}]},
    "client": {"tunggu": "Ditawar", "tungguTeks": "menunggu persetujuan Anda", "slides": [{"kelas": "v1", "art": "edu", "judul": "Proyek Anda", "teks": "Ajukan kebutuhan dan pantau pengerjaannya.", "tombol": [["Proyek", "proyek"], ["Cari Jasa", "jasa"]]}],
      "kpi": [{"nama": "Proyek", "icon": "buku", "tb": "proyek"}, {"nama": "Ditawar", "icon": "struk", "tb": "proyek", "saring": {"status": "Ditawar"}}, {"nama": "Berjalan", "icon": "process", "tb": "proyek", "saring": {"status": "Berjalan"}}, {"nama": "Selesai", "icon": "check", "tb": "proyek", "saring": {"status": "Selesai"}}]},
    "developer": {"slides": [{"kelas": "v2", "art": "edu", "judul": "Ruang developer", "teks": "Kirim penawaran, kelola tugas, serahkan hasil.", "tombol": [["Proyek", "proyek"], ["Layanan Saya", "m_layanan-m_layanan"]]}],
      "kpi": [{"nama": "Permintaan Baru", "icon": "struk", "tb": "proyek", "saring": {"status": "Diajukan"}}, {"nama": "Berjalan", "icon": "process", "tb": "proyek", "saring": {"status": "Berjalan"}}, {"nama": "Review", "icon": "pen", "tb": "proyek", "saring": {"status": "Review"}}, {"nama": "Selesai", "icon": "check", "tb": "proyek", "saring": {"status": "Selesai"}}]},
    "admin": {"slides": [{"kelas": "v0", "art": "laporan", "judul": "Pusat kendali Donat Dev", "teks": "Tugaskan developer, pantau proyek, kelola pengguna.", "tombol": [["Proyek", "proyek"], ["Pengguna", "m_pengguna-m_pengguna"]]}],
      "kpi": [{"nama": "Pengguna", "icon": "person", "tb": "pengguna"}, {"nama": "Layanan", "icon": "database", "tb": "layanan"}, {"nama": "Proyek", "icon": "buku", "tb": "proyek"}, {"nama": "Berjalan", "icon": "process", "tb": "proyek", "saring": {"status": "Berjalan"}}]}
  }
};

var menuData = {
  "rute": {"beranda": "beranda/beranda/1", "dashboard": "beranda/dashboard/1", "profil": "beranda/profil/1", "jasa": "jasa/daftar/1", "proyek": "proyek/daftar/1",
    "m_pengguna-m_pengguna": "m_pengguna/m_pengguna/1", "m_layanan-m_layanan": "m_layanan/m_layanan/1", "m_proyek-m_proyek": "m_proyek/m_proyek/1",
    "pesan": "pesan/kotak/masuk", "lap-rekap": "lap/rekap/semua"},
  "nav": [
    {"id":1,"parent_id":0,"slot":1,"nama":"Beranda","singkat":"Beranda","deskripsi":"","ikon":"house","url":"beranda"},
    {"id":2,"parent_id":0,"slot":3,"nama":"Dashboard","singkat":"Dashboard","deskripsi":"Ringkasan","ikon":"menu","url":"dashboard"},
    {"id":3,"parent_id":0,"slot":2,"nama":"Proyek","singkat":"Proyek","deskripsi":"Permintaan dan pengerjaan","ikon":"buku","url":"proyek"},
    {"id":4,"parent_id":0,"slot":4,"nama":"Jasa","singkat":"Jasa","deskripsi":"Layanan developer","ikon":"cart","url":"jasa"},
    {"id":5,"parent_id":0,"slot":4,"nama":"Kelola","singkat":"Kelola","deskripsi":"","ikon":"database","url":""},
    {"id":51,"parent_id":5,"nama":"Layanan","singkat":"Layanan","deskripsi":"","ikon":"","url":"m_layanan-m_layanan"},
    {"id":52,"parent_id":5,"nama":"Pengguna","singkat":"Pengguna","deskripsi":"","ikon":"","url":"m_pengguna-m_pengguna"},
    {"id":53,"parent_id":5,"nama":"Data Proyek","singkat":"Data","deskripsi":"","ikon":"","url":"m_proyek-m_proyek"},
    {"id":54,"parent_id":5,"nama":"Laporan per Developer","singkat":"Rekap","deskripsi":"","ikon":"","url":"lap-rekap"},
    {"id":7,"parent_id":0,"slot":4,"nama":"Pesan","singkat":"Pesan","deskripsi":"Pesan internal","ikon":"envelope","url":"pesan"},
    {"id":6,"parent_id":0,"slot":5,"nama":"Profil","singkat":"Profil","deskripsi":"Akun","ikon":"person","url":"profil"}
  ]
};
