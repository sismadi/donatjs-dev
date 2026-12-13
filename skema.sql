-- Skema donatjs-dev (manajer proyek dan jasa kustom aplikasi web). Aman dijalankan ulang.

CREATE TABLE IF NOT EXISTS pengguna (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  "nama" TEXT NOT NULL DEFAULT '',
  "email" TEXT NOT NULL DEFAULT '',
  "peran" TEXT NOT NULL DEFAULT '',
  "slug" TEXT NOT NULL DEFAULT '',
  "bio" TEXT NOT NULL DEFAULT '',
  "profil" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT '',
  "email_publik" TEXT NOT NULL DEFAULT '',
  "telepon" TEXT NOT NULL DEFAULT '',
  "website" TEXT NOT NULL DEFAULT '',
  "instagram" TEXT NOT NULL DEFAULT '',
  "facebook" TEXT NOT NULL DEFAULT '',
  "x" TEXT NOT NULL DEFAULT '',
  "linkedin" TEXT NOT NULL DEFAULT '',
  "youtube" TEXT NOT NULL DEFAULT '',
  "tiktok" TEXT NOT NULL DEFAULT '',
  "github" TEXT NOT NULL DEFAULT '',
  "terima_pesan" TEXT NOT NULL DEFAULT 'Ya',
  "keterangan" TEXT NOT NULL DEFAULT '',
  "foto" TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS foto_profil (
  pengguna_id INTEGER PRIMARY KEY,
  kode TEXT NOT NULL UNIQUE,
  tipe TEXT NOT NULL,
  data TEXT NOT NULL,
  ukuran INTEGER NOT NULL,
  ubah INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS layanan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  "pengguna_id" NUMERIC NOT NULL DEFAULT 0,
  "nama" TEXT NOT NULL DEFAULT '',
  "harga" NUMERIC NOT NULL DEFAULT 0,
  "deskripsi" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Aktif'
);

CREATE TABLE IF NOT EXISTS proyek (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  "client_id" NUMERIC NOT NULL DEFAULT 0,
  "developer_id" NUMERIC NOT NULL DEFAULT 0,
  "nama" TEXT NOT NULL DEFAULT '',
  "deskripsi" TEXT NOT NULL DEFAULT '',
  "anggaran" NUMERIC NOT NULL DEFAULT 0,
  "nilai" NUMERIC NOT NULL DEFAULT 0,
  "tenggat" TEXT NOT NULL DEFAULT '',
  "tgl" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Diajukan'
);

CREATE TABLE IF NOT EXISTS tugas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  "proyek_id" NUMERIC NOT NULL DEFAULT 0,
  "nama" TEXT NOT NULL DEFAULT '',
  "tenggat" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Baru'
);

CREATE TABLE IF NOT EXISTS pesan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  "pengirim_id" NUMERIC NOT NULL DEFAULT '',
  "penerima_id" NUMERIC NOT NULL DEFAULT '',
  "nama" TEXT NOT NULL DEFAULT '',
  "isi" TEXT NOT NULL DEFAULT '',
  "tgl" TEXT NOT NULL DEFAULT '',
  "jam" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT '',
  "keterangan" TEXT NOT NULL DEFAULT ''
);

CREATE UNIQUE INDEX IF NOT EXISTS u_pengguna_email ON pengguna(lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS u_pengguna_slug ON pengguna(slug);
CREATE INDEX IF NOT EXISTS i_layanan_pemilik ON layanan(pengguna_id);
CREATE INDEX IF NOT EXISTS i_proyek_client ON proyek(client_id);
CREATE INDEX IF NOT EXISTS i_proyek_developer ON proyek(developer_id);
CREATE INDEX IF NOT EXISTS i_tugas_proyek ON tugas(proyek_id);

CREATE TABLE IF NOT EXISTS akun (pengguna_id INTEGER PRIMARY KEY, salt TEXT NOT NULL, hash TEXT NOT NULL, gagal INTEGER NOT NULL DEFAULT 0, kunci_sampai INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS sesi (token TEXT PRIMARY KEY, pengguna_id INTEGER NOT NULL, habis INTEGER NOT NULL);

-- definisi kolom (tipe form DonatJS)
CREATE TABLE IF NOT EXISTS _kolom (tb TEXT NOT NULL, urut INTEGER NOT NULL, kolom TEXT NOT NULL, tipe TEXT NOT NULL, arr TEXT NOT NULL, perlu TEXT NOT NULL, auto INTEGER NOT NULL, PRIMARY KEY (tb, kolom));

INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 0, 'id', 'hidden', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 1, 'nama', 'text', '', '1', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 2, 'email', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 3, 'peran', 'option', 'client,developer,admin', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 4, 'slug', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 5, 'bio', 'textarea', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 6, 'profil', 'option', 'Privat,Publik', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 7, 'status', 'option', 'Aktif,Nonaktif', '0', 1);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 8, 'email_publik', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 9, 'telepon', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 10, 'website', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 11, 'instagram', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 12, 'facebook', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 13, 'x', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 14, 'linkedin', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 15, 'youtube', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 16, 'tiktok', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 17, 'github', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 18, 'terima_pesan', 'option', 'Ya,Tidak', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pengguna', 19, 'keterangan', 'textarea', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 0, 'id', 'hidden', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 1, 'pengirim_id', 'ref', 'pengguna', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 2, 'penerima_id', 'ref', 'pengguna', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 3, 'nama', 'text', '', '1', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 4, 'isi', 'textarea', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 5, 'tgl', 'date', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 6, 'jam', 'text', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 7, 'status', 'option', 'Belum dibaca,Dibaca', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('pesan', 8, 'keterangan', 'textarea', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('layanan', 0, 'id', 'hidden', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('layanan', 1, 'pengguna_id', 'ref', 'pengguna', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('layanan', 2, 'nama', 'text', '', '1', 0);
INSERT OR REPLACE INTO _kolom VALUES ('layanan', 3, 'harga', 'rp', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('layanan', 4, 'deskripsi', 'textarea', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('layanan', 5, 'status', 'option', 'Aktif,Nonaktif', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 0, 'id', 'hidden', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 1, 'client_id', 'ref', 'pengguna', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 2, 'developer_id', 'ref', 'pengguna', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 3, 'nama', 'text', '', '1', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 4, 'deskripsi', 'textarea', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 5, 'anggaran', 'rp', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 6, 'nilai', 'rp', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 7, 'tenggat', 'date', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 8, 'tgl', 'date', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('proyek', 9, 'status', 'option', 'Diajukan,Ditawar,Berjalan,Review,Selesai,Batal', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('tugas', 0, 'id', 'hidden', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('tugas', 1, 'proyek_id', 'ref', 'proyek', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('tugas', 2, 'nama', 'text', '', '1', 0);
INSERT OR REPLACE INTO _kolom VALUES ('tugas', 3, 'tenggat', 'date', '', '0', 0);
INSERT OR REPLACE INTO _kolom VALUES ('tugas', 4, 'status', 'option', 'Baru,Dikerjakan,Selesai', '0', 0);

-- admin pertama: GANTI email di bawah sebelum dijalankan, lalu setel sandinya lewat /api/setup (lihat README)
INSERT OR IGNORE INTO pengguna ("id", "nama", "email", "peran", "slug", "profil", "status") VALUES (1, 'Admin', 'admin@contoh.id', 'admin', 'admin-utama', 'Privat', 'Aktif');
