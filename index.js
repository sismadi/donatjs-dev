// donatjs-dev: API manajer proyek dan jasa kustom aplikasi web di atas D1. Semua hak akses diperiksa di server. File statis ada di public/.
// POST /api  {t, mod, id, data}  (format d.service.req DonatJS) + header Authorization: Bearer <token>
// Peran: admin, developer, client. Definisi tabel dibaca dari tabel _kolom (skema.sql)
let SKEMA = null, TIPE = null;
async function muatSkema(db) {
  if (SKEMA) return;
  const rows = (await db.prepare('SELECT * FROM _kolom ORDER BY tb, urut').bind().all()).results, s = {}, t = {};
  for (const r of rows) {
    (t[r.tb] ||= []).push({ id: r.kolom, nama: r.tipe, arr: r.arr, info: r.kolom === 'id' ? 'otomatis' : '', perlu: r.perlu, ...(r.auto ? { auto: 1 } : {}) });
    s[r.tb] ||= [];
    if (r.kolom !== 'id') s[r.tb].push({ k: r.kolom, angka: ['number', 'rp', 'ref'].includes(r.tipe), opsi: r.tipe === 'option' ? r.arr.split(',') : null });
  }
  TIPE = t; SKEMA = s;
}

const SESI_MS = 7 * 864e5, KUNCI_MS = 15 * 60e3, MAKS_GAGAL = 5, ITER = 100000;
const FOTO_MAKS = 100 * 1024;                                              // batas foto profil (byte setelah didekode)
const FOTO_JENIS = { 'image/jpeg': [0xff, 0xd8, 0xff], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'image/webp': [0x52, 0x49, 0x46, 0x46] };
const DIRI = ['nama', 'bio', 'profil', 'slug', 'email_publik', 'telepon', 'website', 'instagram', 'facebook', 'x', 'linkedin', 'youtube', 'tiktok', 'github', 'terima_pesan'];
const UMUM = ['id', 'nama', 'peran', 'slug', 'profil', 'terima_pesan'];       // kolom pengguna lain yang boleh dilihat

class Tolak extends Error { constructor(msg, kode = 403) { super(msg); this.kode = kode; } }
const json = (o, status = 200) => Response.json(o, { status, headers: { 'Cache-Control': 'no-store' } });
const wajib = (ok, msg, kode) => { if (!ok) throw new Tolak(msg, kode); };
const wib = () => new Date(Date.now() + 7 * 36e5).toISOString();             // tanggal dan jam Jakarta
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const acak = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
async function hashSandi(pw, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: ITER }, k, 256));
}
const slugify = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

const all = async (db, sql, ...a) => (await db.prepare(sql).bind(...a).all()).results;
const one = (db, sql, ...a) => db.prepare(sql).bind(...a).first();
const run = (db, sql, ...a) => db.prepare(sql).bind(...a).run();

/* ---------- sesi ---------- */
async function siapa(req, db) {
  const t = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!t) return null;
  const u = await one(db, "SELECT p.* FROM sesi s JOIN pengguna p ON p.id = s.pengguna_id WHERE s.token = ? AND s.habis > ? AND p.status != 'Nonaktif'", await sha(t), Date.now());
  wajib(u, 'Sesi habis, silakan masuk lagi', 401);
  return u;
}
async function setelSandi(db, id, pw) {
  wajib(typeof pw === 'string' && pw.length >= 8 && pw.length <= 128 && /[A-Za-z]/.test(pw) && /\d/.test(pw), 'Sandi minimal 8 karakter, berisi huruf dan angka', 400);
  const salt = acak(16);
  await run(db, 'INSERT INTO akun (pengguna_id, salt, hash) VALUES (?1, ?2, ?3) ON CONFLICT(pengguna_id) DO UPDATE SET salt = ?2, hash = ?3, gagal = 0, kunci_sampai = 0', id, salt, await hashSandi(pw, salt));
  await run(db, 'DELETE FROM sesi WHERE pengguna_id = ?', id);
}
async function masuk(db, email, pw) {
  const salah = 'Email atau sandi salah';
  const a = await one(db, "SELECT a.*, p.status, p.nama, p.peran FROM pengguna p JOIN akun a ON a.pengguna_id = p.id WHERE lower(p.email) = ?", String(email || '').toLowerCase());
  const h = await hashSandi(String(pw || '').slice(0, 128), a ? a.salt : 'x');
  wajib(a, salah, 401);
  wajib(a.kunci_sampai < Date.now(), 'Terlalu banyak percobaan, coba lagi nanti', 429);
  if (h !== a.hash) {
    await run(db, 'UPDATE akun SET gagal = CASE WHEN gagal + 1 >= ?1 THEN 0 ELSE gagal + 1 END, kunci_sampai = CASE WHEN gagal + 1 >= ?1 THEN ?2 ELSE 0 END WHERE pengguna_id = ?3', MAKS_GAGAL, Date.now() + KUNCI_MS, a.pengguna_id);
    throw new Tolak(salah, 401);
  }
  wajib(a.status !== 'Nonaktif', 'Akun ini dinonaktifkan', 403);
  const token = acak(32);
  await run(db, 'UPDATE akun SET gagal = 0 WHERE pengguna_id = ?', a.pengguna_id);
  await run(db, 'DELETE FROM sesi WHERE habis < ?', Date.now());
  await run(db, 'INSERT INTO sesi (token, pengguna_id, habis) VALUES (?, ?, ?)', await sha(token), a.pengguna_id, Date.now() + SESI_MS);
  return { token, id: a.pengguna_id, nama: a.nama, peran: a.peran };
}

/* ---------- baca ---------- */
const PUBLIK = ['id', 'peran', 'status', 'foto', ...DIRI];
const pilih = (r, k) => Object.fromEntries(k.map(x => [x, r[x]]));
// layanan yang tampil untuk umum: aktif, milik developer aktif yang profilnya Publik
const LAYANAN = "status = 'Aktif' AND pengguna_id IN (SELECT id FROM pengguna WHERE peran = 'developer' AND profil = 'Publik' AND status != 'Nonaktif')";
const PROYEK = '(client_id = ? OR developer_id = ?)';
// [syarat SQL, parameter] baris yang boleh dibaca; null = tidak boleh sama sekali
function lingkup(u, tb) {
  if (!u) return tb === 'layanan' ? [LAYANAN, []] : null;                     // tamu: hanya layanan (profil publik ditambahkan di boot)
  if (u.peran === 'admin') return ['1', []];
  if (tb === 'pengguna') return [`(id = ? OR (status != 'Nonaktif' AND (profil = 'Publik' OR peran = 'admin'
    OR id IN (SELECT client_id FROM proyek WHERE developer_id = ?) OR id IN (SELECT developer_id FROM proyek WHERE client_id = ?)
    OR id IN (SELECT pengirim_id FROM pesan WHERE penerima_id = ?) OR id IN (SELECT penerima_id FROM pesan WHERE pengirim_id = ?))))`, [u.id, u.id, u.id, u.id, u.id]];
  if (tb === 'pesan') return ['(pengirim_id = ? OR penerima_id = ?)', [u.id, u.id]];
  if (tb === 'layanan') return [`(pengguna_id = ? OR (${LAYANAN}))`, [u.id]];
  if (tb === 'proyek') return [PROYEK, [u.id, u.id]];
  if (tb === 'tugas') return [`proyek_id IN (SELECT id FROM proyek WHERE ${PROYEK})`, [u.id, u.id]];
  return null;                                                                // tabel lain: tolak
}
async function baca(db, u, tb) {
  const s = lingkup(u, tb);
  wajib(s, u ? 'Tidak berhak' : 'Silakan masuk', u ? 403 : 401);
  const rows = await all(db, `SELECT * FROM ${tb} WHERE ${s[0]} ORDER BY id`, ...s[1]);
  if (tb === 'pengguna' && u.peran !== 'admin') return rows.map(r => r.id === u.id ? r : pilih(r, r.profil === 'Publik' ? PUBLIK : UMUM));
  return rows;
}

// seluruh data yang boleh dilihat pengguna ini, dalam bentuk `dataset` DonatJS
async function boot(db, u) {
  const tabel = {};
  for (const tb of Object.keys(SKEMA)) tabel[tb] = { tipe: TIPE[tb], data: lingkup(u, tb) ? await baca(db, u, tb) : [] };
  if (!u) {                                                                   // tamu: hanya profil yang dibuka pemiliknya
    const rows = await all(db, "SELECT * FROM pengguna WHERE status != 'Nonaktif' AND profil = 'Publik'");
    tabel.pengguna.data = rows.map(r => pilih(r, PUBLIK));
  }
  return { dataset: tabel, user: u ? { id: u.id, nama: u.nama, email: u.email } : null };
}

/* ---------- tulis ---------- */
function bersih(tb, data) {
  const o = {};
  for (const c of SKEMA[tb]) {
    if (!data || !(c.k in data)) continue;
    let v = data[c.k] ?? '';
    wajib(['string', 'number'].includes(typeof v) && String(v).length <= 5000, `Isian ${c.k} tidak sah`, 400);
    if (v !== '' && c.angka) { v = Number(v); wajib(Number.isFinite(v), `${c.k} harus angka`, 400); }
    wajib(v === '' || !c.opsi || c.opsi.includes(v), `Pilihan ${c.k} tidak sah`, 400);
    o[c.k] = v;
  }
  return o;
}
async function sisip(db, tb, o) {
  const k = Object.keys(o);
  const r = await run(db, `INSERT INTO ${tb} (${k.map(x => `"${x}"`).join(', ')}) VALUES (${k.map(() => '?').join(', ')})`, ...k.map(x => o[x]));
  return r.meta.last_row_id;
}
const ubah = (db, tb, id, o) => {
  const k = Object.keys(o);
  return k.length ? run(db, `UPDATE ${tb} SET ${k.map(x => `"${x}" = ?`).join(', ')} WHERE id = ?`, ...k.map(x => o[x]), id) : null;
};
async function slugUnik(db, tb, dasar, id) {
  let s0 = slugify(dasar) || 'item'; if (RESERVED.has(s0)) s0 += '-1'; let s = s0, n = 2;
  while (await one(db, `SELECT 1 FROM ${tb} WHERE slug = ? AND id != ?`, s, id || 0)) s = `${s0}-${n++}`;
  return s;
}
async function kirimPesan(db, u, ke, data, siaran) {
  const r = await one(db, 'SELECT id, terima_pesan FROM pengguna WHERE id = ?', Number(ke));
  wajib(r && r.id !== u.id, 'Penerima tidak sah', 400);
  if (!siaran && u.peran !== 'admin' && r.terima_pesan === 'Tidak') {
    wajib(await one(db, 'SELECT 1 FROM pesan WHERE pengirim_id = ? AND penerima_id = ?', r.id, u.id), 'Pengguna ini tidak menerima pesan');
  }
  const nama = String(data?.nama || '').trim(), isi = String(data?.isi || '').trim(), now = wib();
  wajib(nama && isi && nama.length <= 100 && isi.length <= 2000, 'Subjek (maks. 100) dan pesan (maks. 2000) wajib diisi', 400);
  return sisip(db, 'pesan', { pengirim_id: u.id, penerima_id: r.id, nama, isi, tgl: now.slice(0, 10), jam: now.slice(11, 16), status: 'Belum dibaca' });
}
async function tulis(db, u, tb, mod, id, data) {
  wajib(u, 'Silakan masuk', 401);
  const admin = u.peran === 'admin';
  const lama = mod === 'create' ? null : await one(db, `SELECT * FROM ${tb} WHERE id = ?`, Number(id));
  wajib(mod === 'create' || lama, 'Data tidak ditemukan', 404);

  if (tb === 'pesan' && mod === 'create') return { id: await kirimPesan(db, u, data?.penerima_id, data) };
  if (tb === 'pesan' && !admin) {
    wajib(mod === 'update' && lama.penerima_id === u.id, 'Tidak berhak');
    await ubah(db, tb, lama.id, { status: 'Dibaca' });
    return { id: lama.id };
  }

  let o = mod === 'delete' ? {} : bersih(tb, data);
  if (tb === 'pengguna' && lama && lama.id === u.id) {
    // diri sendiri: tidak bisa hapus akun atau mengubah peran dan status
    wajib(mod === 'update', 'Tidak bisa menghapus akun sendiri');
    o = Object.fromEntries(Object.entries(o).filter(([k]) => DIRI.includes(k)));
  } else if (!admin) {
    // selain admin hanya layanan milik developer; proyek dan tugas lewat aksi (alur diperiksa di server)
    wajib(tb === 'layanan' && u.peran === 'developer' && (!lama || lama.pengguna_id === u.id), 'Tidak berhak');
    if (mod !== 'delete') o.pengguna_id = u.id;
  }

  if (mod === 'delete') {
    if (tb === 'pengguna') {
      wajib(!await one(db, 'SELECT 1 FROM proyek WHERE client_id = ? OR developer_id = ?', lama.id, lama.id), 'Pengguna punya proyek, nonaktifkan saja', 409);
      for (const t of ['akun', 'sesi', 'foto_profil', 'layanan']) await run(db, `DELETE FROM ${t} WHERE pengguna_id = ?`, lama.id);
    }
    if (tb === 'proyek') await run(db, 'DELETE FROM tugas WHERE proyek_id = ?', lama.id);
    await run(db, `DELETE FROM ${tb} WHERE id = ?`, lama.id);
    return { id: lama.id };
  }
  if (tb === 'pengguna' && (mod === 'create' || 'slug' in o)) o.slug = await slugUnik(db, tb, o.slug || o.nama || lama?.nama, lama?.id);
  if (mod === 'create') {
    if (tb === 'pengguna') { wajib(o.email, 'Email wajib diisi', 400); o.peran ||= 'client'; o.profil ||= 'Privat'; o.status ||= 'Aktif'; }
    return { id: await sisip(db, tb, o) };
  }
  await ubah(db, tb, lama.id, o);
  return { id: lama.id };
}

/* ---------- alur proyek (dihitung dan diperiksa di server) ---------- */
const RESERVED = new Set(['admin', 'api', 'auth', 'dev', 'jasa', 'proyek', 'beranda', 'dashboard', 'profil', 'pesan']);
const teks = (v, maks) => String(v ?? '').trim().slice(0, maks);
const uang = v => { const n = Number(v || 0); wajib(Number.isFinite(n) && n >= 0 && n <= 1e12, 'Nominal tidak sah', 400); return Math.round(n); };
const tanggal = v => { const s = teks(v, 10); wajib(!s || (/^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s))), 'Tanggal tidak sah', 400); return s; };
const harus = u => wajib(u, 'Silakan masuk', 401);
async function cariDeveloper(db, id) {
  const r = await one(db, "SELECT id FROM pengguna WHERE id = ? AND peran = 'developer' AND status != 'Nonaktif'", Number(id));
  wajib(r, 'Developer tidak tersedia', 400);
  return r.id;
}
async function cariProyek(db, id) {
  const p = await one(db, 'SELECT * FROM proyek WHERE id = ?', Number(id));
  wajib(p, 'Proyek tidak ditemukan', 404);
  return p;
}
// proyek yang boleh dikelola pelaksana: developer proyek itu atau admin
async function proyekKerja(db, u, id) {
  harus(u);
  const p = await cariProyek(db, id);
  wajib(u.peran === 'admin' || (u.peran === 'developer' && p.developer_id === u.id), 'Tidak berhak');
  return p;
}
// ubah proyek hanya bila statusnya belum berubah sejak dibaca (dua orang menekan tombol bersamaan)
async function setelProyek(db, p, o) {
  const k = Object.keys(o);
  const r = await run(db, `UPDATE proyek SET ${k.map(x => `"${x}" = ?`).join(', ')} WHERE id = ? AND status = ? AND developer_id = ? AND nilai = ?`,
    ...k.map(x => o[x]), p.id, p.status, p.developer_id, p.nilai);
  wajib(r.meta.changes === 1, 'Proyek baru saja berubah, muat ulang halaman', 409);
}
// status asal -> tujuan -> siapa yang boleh (admin selalu boleh untuk tujuan yang terdaftar)
const ALUR = {
  Diajukan: { Batal: 'client' },
  Ditawar: { Berjalan: 'client', Diajukan: 'client', Batal: 'client' },
  Berjalan: { Review: 'developer', Batal: 'admin' },
  Review: { Selesai: 'client', Berjalan: 'client', Batal: 'admin' },
};
const TUTUP = ['Selesai', 'Batal'];
const AKSI = {
  async ajukan(db, u, d) {                                                    // client mengajukan proyek, boleh langsung ke developer tertentu
    harus(u);
    wajib(u.peran === 'client', 'Hanya client yang dapat mengajukan proyek');
    const nama = teks(d.nama, 100), deskripsi = teks(d.deskripsi, 3000);
    wajib(nama.length >= 3 && deskripsi.length >= 10, 'Nama minimal 3 huruf dan kebutuhan minimal 10 huruf', 400);
    const developer_id = Number(d.developer_id) ? await cariDeveloper(db, d.developer_id) : 0;
    const id = await sisip(db, 'proyek', { client_id: u.id, developer_id, nama, deskripsi, anggaran: uang(d.anggaran), nilai: 0, tenggat: tanggal(d.tenggat), tgl: wib().slice(0, 10), status: 'Diajukan' });
    return { id };
  },
  async tugaskan(db, u, d) {                                                  // admin memilih atau mengganti developer sebelum proyek berjalan
    harus(u);
    wajib(u.peran === 'admin', 'Tidak berhak');
    const p = await cariProyek(db, d.id);
    wajib(['Diajukan', 'Ditawar'].includes(p.status), 'Developer hanya bisa diganti sebelum proyek berjalan', 400);
    await setelProyek(db, p, { developer_id: await cariDeveloper(db, d.developer_id), nilai: 0, status: 'Diajukan' });
    return {};
  },
  async lepas(db, u, d) {                                                     // developer menolak permintaan; kembali menunggu admin
    const p = await proyekKerja(db, u, d.id);
    wajib(['Diajukan', 'Ditawar'].includes(p.status), 'Proyek sudah berjalan', 400);
    await setelProyek(db, p, { developer_id: 0, nilai: 0, status: 'Diajukan' });
    return {};
  },
  async tawar(db, u, d) {
    const p = await proyekKerja(db, u, d.id);
    wajib(p.developer_id && ['Diajukan', 'Ditawar'].includes(p.status), 'Penawaran tidak bisa dikirim pada status ini', 400);
    const nilai = uang(d.nilai);
    wajib(nilai > 0, 'Nilai penawaran wajib diisi', 400);
    await setelProyek(db, p, { nilai, tenggat: tanggal(d.tenggat) || p.tenggat, status: 'Ditawar' });
    return {};
  },
  async status(db, u, d) {
    harus(u);
    const p = await cariProyek(db, d.id), baru = String(d.status || '');
    const saya = u.peran === 'admin' ? 'admin' : p.client_id === u.id ? 'client' : p.developer_id === u.id ? 'developer' : '';
    wajib(saya, 'Tidak berhak');
    const butuh = (ALUR[p.status] || {})[baru];
    wajib(butuh, 'Perubahan status tidak sah', 400);
    wajib(saya === 'admin' || saya === butuh, 'Tidak berhak');
    // yang disetujui harus sama dengan nilai yang tampil di layar client
    if (p.status === 'Ditawar' && baru === 'Berjalan') wajib(Number(d.nilai) === p.nilai, 'Nilai penawaran berubah, periksa lagi', 409);
    await setelProyek(db, p, baru === 'Diajukan' ? { status: baru, nilai: 0 } : { status: baru });
    return {};
  },
  async tugas_tambah(db, u, d) {
    const p = await proyekKerja(db, u, d.proyek_id);
    wajib(!TUTUP.includes(p.status), 'Proyek sudah ditutup', 400);
    const nama = teks(d.nama, 200);
    wajib(nama, 'Nama tugas wajib diisi', 400);
    wajib((await one(db, 'SELECT COUNT(*) n FROM tugas WHERE proyek_id = ?', p.id)).n < 200, 'Maksimum 200 tugas per proyek', 409);
    return { id: await sisip(db, 'tugas', { proyek_id: p.id, nama, tenggat: tanggal(d.tenggat), status: 'Baru' }) };
  },
  async tugas_status(db, u, d) {
    const t = await one(db, 'SELECT * FROM tugas WHERE id = ?', Number(d.id));
    wajib(t, 'Tugas tidak ditemukan', 404);
    const p = await proyekKerja(db, u, t.proyek_id);
    wajib(!TUTUP.includes(p.status), 'Proyek sudah ditutup', 400);
    wajib(['Baru', 'Dikerjakan', 'Selesai'].includes(d.status), 'Status tugas tidak sah', 400);
    await ubah(db, 'tugas', t.id, { status: d.status });
    return {};
  },
  async tugas_hapus(db, u, d) {
    const t = await one(db, 'SELECT * FROM tugas WHERE id = ?', Number(d.id));
    wajib(t, 'Tugas tidak ditemukan', 404);
    const p = await proyekKerja(db, u, t.proyek_id);
    wajib(!TUTUP.includes(p.status), 'Proyek sudah ditutup', 400);
    await run(db, 'DELETE FROM tugas WHERE id = ?', t.id);
    return {};
  },
  // terbuka tanpa login
  async register(db, u, d) {
    const nama = String(d.nama || '').trim(), email = String(d.email || '').trim().toLowerCase();
    wajib(nama.length >= 2 && nama.length <= 100 && email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Nama atau email tidak sah', 400);
    wajib(typeof d.password === 'string' && d.password.length >= 8 && d.password.length <= 128 && /[A-Za-z]/.test(d.password) && /\d/.test(d.password), 'Sandi minimal 8 karakter, berisi huruf dan angka', 400);
    wajib(!await one(db, 'SELECT 1 FROM pengguna WHERE lower(email) = ?', email), 'Email sudah terdaftar', 409);
    const id = await sisip(db, 'pengguna', { nama, email, peran: 'client', slug: await slugUnik(db, 'pengguna', nama), profil: 'Privat', status: 'Aktif', terima_pesan: 'Ya' });
    await setelSandi(db, id, d.password);
    return {};
  },
  // foto profil disimpan di D1 (tabel foto_profil), maksimum FOTO_MAKS; pengguna.foto berisi kode acak untuk alamat /api/foto/<kode>
  async foto_simpan(db, u, d) {
    wajib(u, 'Silakan masuk', 401);
    const id = Number(d.id || u.id);
    wajib(id === u.id || u.peran === 'admin', 'Tidak berhak');
    wajib(await one(db, 'SELECT 1 FROM pengguna WHERE id = ?', id), 'Pengguna tidak ditemukan', 404);
    if (d.gambar === '') {                                                    // hapus foto
      await db.batch([db.prepare('DELETE FROM foto_profil WHERE pengguna_id = ?').bind(id), db.prepare("UPDATE pengguna SET foto = '' WHERE id = ?").bind(id)]);
      return { foto: '' };
    }
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof d.gambar === 'string' ? d.gambar : '');
    wajib(m, 'Foto harus berformat JPEG, PNG, atau WebP', 400);
    let bin; try { bin = atob(m[2]); } catch { throw new Tolak('Data foto tidak sah', 400); }
    wajib(bin.length <= FOTO_MAKS, `Foto terlalu besar, maksimum ${FOTO_MAKS / 1024} KB`, 413);
    wajib(FOTO_JENIS[m[1]].every((x, i) => bin.charCodeAt(i) === x), 'Isi berkas bukan gambar yang sah', 400);   // cek tanda berkas, bukan hanya tipe yang diklaim
    const kode = acak(12);
    await db.batch([
      db.prepare('INSERT INTO foto_profil (pengguna_id, kode, tipe, data, ukuran, ubah) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(pengguna_id) DO UPDATE SET kode = ?2, tipe = ?3, data = ?4, ukuran = ?5, ubah = ?6').bind(id, kode, m[1], m[2], bin.length, Date.now()),
      db.prepare('UPDATE pengguna SET foto = ? WHERE id = ?').bind(kode, id),
    ]);
    return { foto: kode };
  },
};

/* ---------- router ---------- */
async function api(req, env) {
  const db = env.DB, jalur = new URL(req.url).pathname;
  await muatSkema(db);
  wajib(req.method === 'POST', 'Gunakan POST', 405);
  // token di header dan wajib JSON: situs lain tidak bisa mengirim atas nama pengguna
  wajib((req.headers.get('Content-Type') || '').includes('json'), 'Content-Type harus application/json', 415);
  const teks = await req.text();
  wajib(teks.length <= 250000, 'Data terlalu besar', 413);   // foto maks. 100 KB menjadi ±137 ribu karakter base64
  let b; try { b = JSON.parse(teks); } catch { throw new Tolak('JSON tidak sah', 400); }
  wajib(b && typeof b === 'object', 'JSON tidak sah', 400);
  const data = b.data || {};

  if (jalur === '/api/setup') {                                               // sandi admin pertama, sekali saja
    wajib(env.SETUP_KEY && req.headers.get('x-setup-key') === env.SETUP_KEY, 'Tidak berhak');
    wajib(!await one(db, "SELECT 1 FROM akun a JOIN pengguna p ON p.id = a.pengguna_id WHERE p.peran = 'admin'"), 'Admin sudah disetel', 409);
    const p = await one(db, "SELECT id FROM pengguna WHERE lower(email) = ? AND peran = 'admin'", String(b.email || '').toLowerCase());
    wajib(p, 'Email admin tidak ditemukan', 404);
    await setelSandi(db, p.id, b.password);
    return { status: true };
  }
  wajib(jalur === '/api', 'Tidak ditemukan', 404);

  const { mod } = b;
  if (mod === 'login') return { status: true, ...await masuk(db, data.email, data.password) };
  const u = await siapa(req, db);
  if (mod === 'logout') {
    await run(db, 'DELETE FROM sesi WHERE token = ?', await sha((req.headers.get('Authorization') || '').replace(/^Bearer /, '')));
    return { status: true };
  }
  if (mod === 'me') { wajib(u, 'Silakan masuk', 401); return { status: true, data: { id: u.id, nama: u.nama, email: u.email, peran: u.peran } }; }
  if (mod === 'password') {                                                   // admin: akun siapa saja; lainnya: sendiri dengan sandi lama
    wajib(u, 'Silakan masuk', 401);
    const id = Number(b.id || u.id);
    if (u.peran !== 'admin' || id === u.id) {
      wajib(id === u.id, 'Tidak berhak');
      const a = await one(db, 'SELECT * FROM akun WHERE pengguna_id = ?', id);
      wajib(a && await hashSandi(String(data.lama || ''), a.salt) === a.hash, 'Sandi lama salah', 400);
    }
    wajib(await one(db, 'SELECT 1 FROM pengguna WHERE id = ?', id), 'Pengguna tidak ditemukan', 404);
    await setelSandi(db, id, data.password);
    return { status: true };
  }
  if (mod === 'boot') return { status: true, ...await boot(db, u) };
  if (Object.hasOwn(AKSI, mod)) return { status: true, ...await AKSI[mod](db, u, data) };

  const tb = mod === 'table' ? b.nama : b.t;
  wajib(Object.hasOwn(SKEMA, tb), 'Tabel tidak ada', 404);
  if (mod === 'table' || mod === 'read') return { status: true, tb, data: await baca(db, u, tb) };
  wajib(['create', 'update', 'delete'].includes(mod), 'mod tidak dikenal', 400);
  return { status: true, tb, ...await tulis(db, u, tb, mod, b.id, b.data) };
}

// alamat foto memakai kode acak (tidak bisa ditebak) dan tidak pernah berubah isinya, jadi aman di-cache lama
async function kirimFoto(db, kode) {
  const r = await one(db, 'SELECT tipe, data FROM foto_profil WHERE kode = ?', kode);
  if (!r) return new Response('Tidak ditemukan', { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return new Response(Uint8Array.from(atob(r.data), c => c.charCodeAt(0)), { headers: {
    'Content-Type': r.tipe, 'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
  } });
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname !== '/api' && !pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try {
      const f = req.method === 'GET' && /^\/api\/foto\/([0-9a-f]{16,64})$/.exec(pathname);
      if (f) return await kirimFoto(env.DB, f[1]);
      return json(await api(req, env));
    } catch (e) {
      if (e instanceof Tolak) return json({ status: false, msg: e.message }, e.kode);
      if (/UNIQUE/i.test(e.message)) return json({ status: false, msg: 'Data sudah ada' }, 409);
      console.error(e);
      return json({ status: false, msg: 'Kesalahan server' }, 500);
    }
  },
};
