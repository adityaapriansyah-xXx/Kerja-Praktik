const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const bcrypt = require('bcryptjs');

const saltRounds = 10;

// Inisialisasi Database SQLite
const dbPath = path.join(__dirname, 'pdam.sqlite');
const db = new DatabaseSync(dbPath);

// Aktifkan WAL mode untuk performa yang lebih baik
try { db.exec('PRAGMA journal_mode=WAL;'); } catch(e) {}

// Buat tabel users jika belum ada
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL COLLATE NOCASE,
    password TEXT NOT NULL,
    role TEXT NOT NULL,
    nama TEXT NOT NULL,
    nip TEXT,
    divisi TEXT,
    email TEXT,
    phone TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Migrasi kolom tambahan jika tabel sudah ada sebelumnya
try { db.exec('ALTER TABLE users ADD COLUMN email TEXT;'); } catch(e) {}
try { db.exec('ALTER TABLE users ADD COLUMN phone TEXT;'); } catch(e) {}
try { db.exec('ALTER TABLE users ADD COLUMN plain_password TEXT;'); } catch(e) {}
try { db.exec("ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'Aktif';"); } catch(e) {}

// =========================================================
// TABEL: kualitas_air
// =========================================================
db.exec(`
  CREATE TABLE IF NOT EXISTS kualitas_air (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    no_sample TEXT UNIQUE NOT NULL,
    waktu TEXT NOT NULL,
    lokasi TEXT NOT NULL,
    turbidity REAL NOT NULL,
    tds REAL NOT NULL,
    ph REAL NOT NULL,
    temp REAL NOT NULL,
    petugas TEXT NOT NULL,
    petugas_id INTEGER,
    status TEXT NOT NULL DEFAULT 'Memenuhi Baku Mutu',
    catatan TEXT DEFAULT '',
    foto_turbidity TEXT DEFAULT '',
    foto_tds TEXT DEFAULT '',
    foto_ph TEXT DEFAULT '',
    foto_temp TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (petugas_id) REFERENCES users(id) ON DELETE SET NULL
  );
`);



// =========================================================
// TABEL: log_aktivitas
// =========================================================
db.exec(`
  CREATE TABLE IF NOT EXISTS log_aktivitas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    waktu TEXT NOT NULL,
    user TEXT NOT NULL,
    user_id INTEGER,
    aksi TEXT NOT NULL,
    kategori TEXT NOT NULL DEFAULT 'Sistem',
    ip TEXT DEFAULT '-',
    status TEXT DEFAULT 'Sukses',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
  );
`);

// Seed default users jika belum ada (tidak mereset database atau data yang sudah ada)
const seedUsers = [
  {
    username: 'admin',
    password: 'admin1234',
    role: 'admin',
    nama: 'Admin Utama',
    nip: '19850101 201001 1 001',
    divisi: 'Admin',
    phone: '081269001122',
    status: 'Aktif'
  },
  {
    username: 'petugas',
    password: 'pdam1234',
    role: 'user',
    nama: 'Ahmad Fauzi, S.Si.',
    nip: '19890412 201503 1 002',
    divisi: 'Petugas',
    phone: '081269348123',
    status: 'Aktif'
  },
  {
    username: 'rian',
    password: 'pdam1234',
    role: 'user',
    nama: 'Muhammad Rian, A.Md.',
    nip: '19920824 201801 1 004',
    divisi: 'Petugas',
    phone: '085277123991',
    status: 'Aktif'
  },
  {
    username: 'siti',
    password: 'pdam1234',
    role: 'user',
    nama: 'Siti Nurhaliza, S.T.',
    nip: '19941105 202012 2 001',
    divisi: 'Petugas',
    phone: '082165438810',
    status: 'Aktif'
  },
  {
    username: 'herman',
    password: 'pdam1234',
    role: 'user',
    nama: 'Herman Syahputra',
    nip: '19870315 201402 1 001',
    divisi: 'Petugas',
    phone: '081370912234',
    status: 'Aktif'
  },
  {
    username: 'dedi',
    password: 'pdam1234',
    role: 'user',
    nama: 'Dedi Kurniawan',
    nip: '19900210 201604 1 003',
    divisi: 'Petugas',
    phone: '085361224578',
    status: 'Aktif'
  },
  {
    username: 'cutputri',
    password: 'pdam1234',
    role: 'user',
    nama: 'Cut Putri Wahyuni, A.Md.',
    nip: '19960719 202203 2 005',
    divisi: 'Petugas',
    phone: '081260889123',
    status: 'Aktif'
  },
  {
    username: 'zulkifli',
    password: 'pdam1234',
    role: 'user',
    nama: 'Zulkifli',
    nip: '19850508 201201 1 002',
    divisi: 'Petugas',
    phone: '085298110045',
    status: 'Aktif'
  },
  {
    username: 'bambang',
    password: 'pdam1234',
    role: 'user',
    nama: 'Bambang Irawan',
    nip: '19910930 201703 1 006',
    divisi: 'Petugas',
    phone: '082276543119',
    status: 'Nonaktif'
  }
];

const checkUserStmt = db.prepare('SELECT id FROM users WHERE username = ?');
const insertUserStmt = db.prepare(`
  INSERT INTO users (username, password, plain_password, role, nama, nip, divisi, phone, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const u of seedUsers) {
  const existing = checkUserStmt.get(u.username);
  if (!existing) {
    const saltRounds = 10;
    const hashedPassword = bcrypt.hashSync(u.password, saltRounds);
    insertUserStmt.run(u.username, hashedPassword, u.password, u.role, u.nama, u.nip, u.divisi, u.phone || '', u.status || 'Aktif');
  } else {
    // Pastikan user yang sudah ada memiliki plain_password dan phone terisi jika kosong
    try {
      db.prepare(`
        UPDATE users
        SET plain_password = COALESCE(NULLIF(plain_password, ''), ?),
            phone = COALESCE(NULLIF(phone, ''), ?),
            status = COALESCE(NULLIF(status, ''), ?)
        WHERE id = ?
      `).run(u.password, u.phone || '', u.status || 'Aktif', existing.id);
    } catch(e) {}
  }
}

// Update semua user jika ada yang plain_password masih NULL
try {
  db.exec("UPDATE users SET plain_password = 'admin123' WHERE username = 'admin' AND (plain_password IS NULL OR plain_password = '');");
  db.exec("UPDATE users SET plain_password = 'pdam1234' WHERE role = 'user' AND (plain_password IS NULL OR plain_password = '');");
  db.exec("UPDATE users SET status = 'Aktif' WHERE status IS NULL OR status = '';");
} catch(e) {}

/**
 * Mencari user berdasarkan username (case-insensitive)
 */
function getUserByUsername(username) {
  if (!username || typeof username !== 'string') return null;
  const stmt = db.prepare('SELECT * FROM users WHERE username = ?');
  return stmt.get(username.trim());
}

/**
 * Mencari user berdasarkan ID
 */
function getUserById(id) {
  if (!id) return null;
  const stmt = db.prepare('SELECT id, username, role, nama, nip, divisi, email, phone, status, created_at FROM users WHERE id = ?');
  return stmt.get(id);
}

/**
 * Validasi username dan password menggunakan bcrypt
 * @returns {object|null} Objek user tanpa password jika valid, atau null jika gagal
 */
function verifyCredentials(username, password) {
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return null;
  }
  
  const user = getUserByUsername(username);
  if (!user) {
    // Jalankan hashing dummy untuk mencegah timing attack
    bcrypt.compareSync(password, '$2a$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUUabcdefghijk');
    return null;
  }

  const isMatch = bcrypt.compareSync(password, user.password);
  if (!isMatch) {
    return null;
  }

  return {
    id: user.id,
    username: user.username,
    role: user.role,
    nama: user.nama,
    nip: user.nip || '',
    divisi: user.divisi || '',
    email: user.email || '',
    phone: user.phone || '',
    status: user.status || 'Aktif'
  };
}

/**
 * Mengubah password pengguna
 */
function updatePassword(userId, newPassword) {
  const saltRounds = 10;
  const hashedPassword = bcrypt.hashSync(newPassword, saltRounds);
  const stmt = db.prepare('UPDATE users SET password = ? WHERE id = ?');
  stmt.run(hashedPassword, userId);
  return true;
}

/**
 * Memperbarui data profil pengguna
 */
function updateUserProfile(userId, { nama, username, email, phone }) {
  if (!userId || !nama || !username) {
    return { success: false, message: 'Nama lengkap dan username tidak boleh kosong.' };
  }

  const cleanNama = nama.trim();
  const cleanUsername = username.trim();
  const cleanEmail = (email || '').trim();
  const cleanPhone = (phone || '').trim();

  // Validasi format username
  if (cleanUsername.length < 3) {
    return { success: false, message: 'Username minimal harus 3 karakter.' };
  }

  // Periksa apakah username sudah dipakai oleh user lain
  const checkStmt = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?');
  const existing = checkStmt.get(cleanUsername, userId);
  if (existing) {
    return { success: false, message: `Username "${cleanUsername}" sudah digunakan oleh pengguna lain.` };
  }

  const updateStmt = db.prepare(`
    UPDATE users
    SET nama = ?, username = ?, email = ?, phone = ?
    WHERE id = ?
  `);
  updateStmt.run(cleanNama, cleanUsername, cleanEmail, cleanPhone, userId);

  const updatedUser = getUserById(userId);
  return {
    success: true,
    message: 'Profil Anda berhasil disimpan.',
    user: updatedUser
  };
}

/**
 * Memperbarui kata sandi dengan verifikasi kata sandi lama
 */
function updateUserPasswordWithVerification(userId, currentPassword, newPassword) {
  if (!userId || !currentPassword || !newPassword) {
    return { success: false, message: 'Kata sandi saat ini dan kata sandi baru wajib diisi.' };
  }

  if (newPassword.length < 6) {
    return { success: false, message: 'Kata sandi baru minimal harus 6 karakter.' };
  }

  const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
  const user = stmt.get(userId);
  if (!user) {
    return { success: false, message: 'Pengguna tidak ditemukan.' };
  }

  const isMatch = bcrypt.compareSync(currentPassword, user.password);
  if (!isMatch) {
    return { success: false, message: 'Kata sandi saat ini (lama) tidak sesuai.' };
  }

  const saltRounds = 10;
  const hashedPassword = bcrypt.hashSync(newPassword, saltRounds);
  const updateStmt = db.prepare('UPDATE users SET password = ?, plain_password = ? WHERE id = ?');
  updateStmt.run(hashedPassword, newPassword, userId);

  return { success: true, message: 'Kata sandi akun Anda berhasil diperbarui.' };
}

/**
 * Mengambil seluruh akun petugas (role: user) untuk ditampilkan ke admin
 * Password petugas tidak disertakan demi menjaga privasi dan keamanan kredensial
 */
function getAllPetugas() {
  const stmt = db.prepare(`
    SELECT id, username, role, nama, nip, divisi, phone, status, created_at
    FROM users
    WHERE role = 'user'
    ORDER BY id ASC
  `);
  return stmt.all().map(p => ({
    id: p.id,
    nama: p.nama,
    username: p.username,
    nip: p.nip || '-',
    divisi: p.divisi || 'Petugas',
    wa: p.phone || '-',
    status: p.status || 'Aktif',
    lastLogin: 'Aktif baru saja'
  }));
}

/**
 * Mereset password akun petugas oleh admin
 */
function resetPetugasPassword(id, newPassword) {
  if (!id) {
    return { success: false, message: 'ID petugas tidak valid.' };
  }
  if (!newPassword || typeof newPassword !== 'string' || newPassword.trim().length < 6) {
    return { success: false, message: 'Password baru minimal 6 karakter.' };
  }
  const idNum = parseInt(id, 10);
  const user = db.prepare('SELECT id, nama, username, role FROM users WHERE id = ?').get(idNum);
  if (!user) {
    return { success: false, message: 'Petugas tidak ditemukan.' };
  }
  if (user.role !== 'user') {
    return { success: false, message: 'Hanya akun petugas yang dapat direset melalui fitur ini.' };
  }
  const cleanPass = newPassword.trim();
  const hashedPassword = bcrypt.hashSync(cleanPass, saltRounds);
  db.prepare('UPDATE users SET password = ?, plain_password = NULL WHERE id = ?').run(hashedPassword, idNum);
  return { success: true, message: `Password petugas "${user.nama}" (@${user.username}) berhasil direset!` };
}

/**
 * Menyimpan data petugas baru atau memperbarui data petugas yang sudah ada
 */
function savePetugas({ id, nama, username, password, nip, divisi, wa, status }) {
  if (!nama || !username) {
    return { success: false, message: 'Nama lengkap dan username petugas wajib diisi.' };
  }

  const cleanNama = nama.trim();
  const cleanUsername = username.trim().toLowerCase();
  const cleanNip = (nip || '').trim();
  const cleanDivisi = (divisi || 'Petugas').trim();
  const cleanWa = (wa || '').trim();
  const cleanStatus = (status || 'Aktif').trim();
  const cleanPassword = (password || 'pdam1234').trim();

  const idNum = parseInt(id, 10);

  if (idNum > 0) {
    // Mode Update profil petugas (password tidak diubah di sini, gunakan fitur reset password)
    const checkStmt = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE AND id != ?');
    const existing = checkStmt.get(cleanUsername, idNum);
    if (existing) {
      return { success: false, message: `Username "${cleanUsername}" sudah digunakan oleh petugas lain.` };
    }

    const updateStmt = db.prepare(`
      UPDATE users
      SET nama = ?, username = ?, nip = ?, divisi = ?, phone = ?, status = ?
      WHERE id = ?
    `);
    updateStmt.run(cleanNama, cleanUsername, cleanNip, cleanDivisi, cleanWa, cleanStatus, idNum);

    return { success: true, message: `Data petugas "${cleanNama}" berhasil diperbarui.` };
  } else {
    // Mode Tambah Baru
    const checkStmt = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE');
    const existing = checkStmt.get(cleanUsername);
    if (existing) {
      return { success: false, message: `Username "${cleanUsername}" sudah terdaftar. Gunakan username lain.` };
    }

    const hashedPassword = bcrypt.hashSync(cleanPassword, saltRounds);
    const insertStmt = db.prepare(`
      INSERT INTO users (username, password, plain_password, role, nama, nip, divisi, phone, status)
      VALUES (?, ?, NULL, 'user', ?, ?, ?, ?, ?)
    `);
    insertStmt.run(cleanUsername, hashedPassword, cleanNama, cleanNip, cleanDivisi, cleanWa, cleanStatus);

    return { success: true, message: `Akun petugas "${cleanNama}" berhasil didaftarkan.` };
  }
}

/**
 * Toggle status petugas (Aktif / Nonaktif)
 */
function togglePetugasStatus(id) {
  const idNum = parseInt(id, 10);
  const stmt = db.prepare('SELECT id, status, nama FROM users WHERE id = ?');
  const user = stmt.get(idNum);
  if (!user) return { success: false, message: 'Petugas tidak ditemukan.' };

  const newStatus = user.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
  db.prepare('UPDATE users SET status = ? WHERE id = ?').run(newStatus, idNum);
  return { success: true, newStatus, message: `Status petugas "${user.nama}" diubah menjadi ${newStatus}.` };
}

/**
 * Menghapus akun petugas dari sistem
 */
function deletePetugas(id) {
  const idNum = parseInt(id, 10);
  const stmt = db.prepare("SELECT id, nama FROM users WHERE id = ? AND role = 'user'");
  const user = stmt.get(idNum);
  if (!user) return { success: false, message: 'Petugas tidak ditemukan atau tidak dapat dihapus.' };

  db.prepare('DELETE FROM users WHERE id = ?').run(idNum);
  return { success: true, message: `Akun petugas "${user.nama}" telah berhasil dihapus.` };
}

// =========================================================
// FUNGSI: KUALITAS AIR
// =========================================================

/**
 * Mengambil semua data kualitas air, diurutkan terbaru dulu
 */
function getAllKualitasAir() {
  const stmt = db.prepare(`
    SELECT * FROM kualitas_air ORDER BY id DESC
  `);
  return stmt.all().map(r => ({
    id: r.id,
    no: r.no_sample,
    waktu: r.waktu,
    lokasi: r.lokasi,
    turbidity: r.turbidity,
    tds: r.tds,
    ph: r.ph,
    temp: r.temp,
    petugas: r.petugas,
    petugas_id: r.petugas_id,
    status: r.status,
    catatan: r.catatan || '',
    photos: {
      turbidity: r.foto_turbidity || '',
      tds: r.foto_tds || '',
      ph: r.foto_ph || '',
      temp: r.foto_temp || ''
    },
    foto: r.foto_turbidity ? 'ada' : 'tidak ada'
  }));
}

/**
 * Mengambil data kualitas air milik petugas tertentu
 */
function getKualitasAirByPetugas(petugasId) {
  const stmt = db.prepare(`
    SELECT * FROM kualitas_air WHERE petugas_id = ? ORDER BY id DESC
  `);
  return stmt.all(petugasId).map(r => ({
    id: r.id,
    no: r.no_sample,
    waktu: r.waktu,
    lokasi: r.lokasi,
    turbidity: r.turbidity,
    tds: r.tds,
    ph: r.ph,
    temp: r.temp,
    petugas: r.petugas,
    petugas_id: r.petugas_id,
    status: r.status,
    catatan: r.catatan || '',
    photos: {
      turbidity: r.foto_turbidity || '',
      tds: r.foto_tds || '',
      ph: r.foto_ph || '',
      temp: r.foto_temp || ''
    }
  }));
}

/**
 * Menyimpan data kualitas air baru ke database
 */
function saveKualitasAir({ no_sample, waktu, lokasi, turbidity, tds, ph, temp, petugas, petugas_id, catatan, foto_turbidity, foto_tds, foto_ph, foto_temp }) {
  if (!no_sample || !lokasi || !petugas) {
    return { success: false, message: 'Data tidak lengkap.' };
  }

  const isNormal = turbidity <= 3.0 && tds <= 300 && (ph >= 6.5 && ph <= 8.5);
  const status = isNormal ? 'Memenuhi Baku Mutu' : 'Perhatian / Anomali';

  // Cek apakah no_sample sudah ada
  const existing = db.prepare('SELECT id FROM kualitas_air WHERE no_sample = ?').get(no_sample);
  if (existing) {
    return { success: false, message: `Nomor sample "${no_sample}" sudah ada di database.` };
  }

  const stmt = db.prepare(`
    INSERT INTO kualitas_air
      (no_sample, waktu, lokasi, turbidity, tds, ph, temp, petugas, petugas_id, status, catatan, foto_turbidity, foto_tds, foto_ph, foto_temp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    no_sample, waktu, lokasi,
    turbidity, tds, ph, temp,
    petugas, petugas_id || null, status,
    catatan || '',
    foto_turbidity || '', foto_tds || '', foto_ph || '', foto_temp || ''
  );
  return { success: true, message: `Data kualitas air ${no_sample} berhasil disimpan.`, status };
}

/**
 * Menghapus data kualitas air berdasarkan ID
 */
function deleteKualitasAir(id) {
  const idNum = parseInt(id, 10);
  const existing = db.prepare('SELECT id FROM kualitas_air WHERE id = ?').get(idNum);
  if (!existing) return { success: false, message: 'Data tidak ditemukan.' };
  db.prepare('DELETE FROM kualitas_air WHERE id = ?').run(idNum);
  return { success: true, message: 'Data kualitas air berhasil dihapus.' };
}



// =========================================================
// FUNGSI: LOG AKTIVITAS
// =========================================================

/**
 * Mengambil semua log aktivitas
 */
function getAllLog() {
  return db.prepare('SELECT * FROM log_aktivitas ORDER BY id DESC LIMIT 200').all().map(r => ({
    id: r.id,
    waktu: r.waktu,
    user: r.user,
    user_id: r.user_id,
    aksi: r.aksi,
    kategori: r.kategori,
    ip: r.ip || '-',
    status: r.status || 'Sukses'
  }));
}

/**
 * Menyimpan satu entri log aktivitas
 */
function addLog({ waktu, user, user_id, aksi, kategori, ip, status }) {
  try {
    db.prepare(`
      INSERT INTO log_aktivitas (waktu, user, user_id, aksi, kategori, ip, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(waktu || new Date().toISOString(), user, user_id || null, aksi, kategori || 'Sistem', ip || '-', status || 'Sukses');
    return { success: true };
  } catch (e) {
    return { success: false, message: e.message };
  }
}

// =========================================================
// SEED DATA: KUALITAS AIR (jika tabel masih kosong)
// =========================================================
const kualitasCount = db.prepare('SELECT COUNT(*) as cnt FROM kualitas_air').get();
if (kualitasCount.cnt === 0) {
  const seedKualitas = [
    { no_sample: 'SMP-2026-104', waktu: '28 Okt 2026, 06:00 WIB', lokasi: 'WTP 3', turbidity: 1.25, tds: 138, ph: 7.20, temp: 27.4, petugas: 'Ahmad Fauzi (Lab)', petugas_id: 2, catatan: 'Proses koagulasi & filtrasi pasir silika bekerja optimal, air jernih dan higienis.' },
    { no_sample: 'SMP-2026-103', waktu: '28 Okt 2026, 03:00 WIB', lokasi: 'WTP 4', turbidity: 1.40, tds: 145, ph: 7.28, temp: 27.8, petugas: 'Muhammad Rian', petugas_id: 3, catatan: 'Kualitas air di reservoir penampungan siap distribusi ke pelanggan wilayah barat.' },
    { no_sample: 'SMP-2026-102', waktu: '27 Okt 2026, 21:00 WIB', lokasi: 'WTP 2', turbidity: 2.10, tds: 152, ph: 7.15, temp: 27.6, petugas: 'Siti Nurhaliza', petugas_id: 4, catatan: 'Flok mengendap sempurna pada clarifier tank, kekeruhan turun drastis dari intake.' },
    { no_sample: 'SMP-2026-101', waktu: '27 Okt 2026, 18:00 WIB', lokasi: 'WTP 1', turbidity: 28.5, tds: 195, ph: 6.95, temp: 28.1, petugas: 'Herman Syahputra', petugas_id: 5, catatan: 'Air baku Krueng Langsa pasca hujan di hulu sungai, penyesuaian dosis PAC dilakukan.' },
    { no_sample: 'SMP-2026-100', waktu: '27 Okt 2026, 15:00 WIB', lokasi: 'WTP 3', turbidity: 1.15, tds: 135, ph: 7.30, temp: 27.2, petugas: 'Cut Putri Wahyuni', petugas_id: null, catatan: 'Air memenuhi seluruh standar Permenkes No. 2/2023 tanpa residu berlebih.' },
    { no_sample: 'SMP-2026-098', waktu: '27 Okt 2026, 12:00 WIB', lokasi: 'WTP 2', turbidity: 1.85, tds: 148, ph: 7.15, temp: 27.5, petugas: 'Ahmad Fauzi (Lab)', petugas_id: 2, catatan: 'Dosis PAC 18 ppm, flok mengendap stabil di dasar clarifier.' },
    { no_sample: 'SMP-2026-095', waktu: '27 Okt 2026, 06:00 WIB', lokasi: 'WTP 4', turbidity: 1.30, tds: 142, ph: 7.25, temp: 27.2, petugas: 'Ahmad Fauzi (Lab)', petugas_id: 2, catatan: 'Kualitas air jernih stabil siap salur ke pelanggan Kota Langsa.' },
    { no_sample: 'SMP-2026-091', waktu: '26 Okt 2026, 12:00 WIB', lokasi: 'WTP 3', turbidity: 1.10, tds: 132, ph: 7.35, temp: 27.0, petugas: 'Ahmad Fauzi (Lab)', petugas_id: 2, catatan: 'Semua parameter memenuhi standar baku mutu Permenkes No. 2/2023.' }
  ];
  const insertKualitas = db.prepare(`
    INSERT INTO kualitas_air (no_sample, waktu, lokasi, turbidity, tds, ph, temp, petugas, petugas_id, status, catatan)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const k of seedKualitas) {
    const isNormal = k.turbidity <= 3.0 && k.tds <= 300 && (k.ph >= 6.5 && k.ph <= 8.5);
    insertKualitas.run(k.no_sample, k.waktu, k.lokasi, k.turbidity, k.tds, k.ph, k.temp, k.petugas, k.petugas_id, isNormal ? 'Memenuhi Baku Mutu' : 'Perhatian / Anomali', k.catatan);
  }
}



// =========================================================
// SEED DATA: LOG AKTIVITAS (jika tabel masih kosong)
// =========================================================
const logCount = db.prepare('SELECT COUNT(*) as cnt FROM log_aktivitas').get();
if (logCount.cnt === 0) {
  const seedLog = [
    { waktu: '28 Okt 2026, 00:35 WIB', user: 'Admin Utama', user_id: 1, aksi: 'Membuka Dashboard Monitoring Sistem', kategori: 'Autentikasi', ip: '192.168.1.10' },
    { waktu: '28 Okt 2026, 00:20 WIB', user: 'Muhammad Rian', user_id: 3, aksi: 'Mengirim Laporan Kerusakan: Pompa Dosing (#KR-2026-089)', kategori: 'Laporan Kerusakan', ip: '192.168.1.45' },
    { waktu: '28 Okt 2026, 06:05 WIB', user: 'Ahmad Fauzi', user_id: 2, aksi: 'Input Hasil Uji Kualitas Air (SMP-2026-104)', kategori: 'Input Data', ip: '192.168.1.28' },
    { waktu: '27 Okt 2026, 19:45 WIB', user: 'Ahmad Fauzi', user_id: 2, aksi: 'Mengirim Laporan Kerusakan: Sensor Turbidimeter (#KR-2026-088)', kategori: 'Laporan Kerusakan', ip: '192.168.1.28' },
    { waktu: '27 Okt 2026, 17:10 WIB', user: 'Admin Utama', user_id: 1, aksi: 'Pembaruan Data Petugas: Cut Putri Wahyuni', kategori: 'Manajemen User', ip: '192.168.1.10' },
    { waktu: '27 Okt 2026, 15:15 WIB', user: 'Cut Putri Wahyuni', user_id: null, aksi: 'Input Hasil Uji Kualitas Air (SMP-2026-100)', kategori: 'Input Data', ip: '192.168.1.33' }
  ];
  const insertLog = db.prepare(`
    INSERT INTO log_aktivitas (waktu, user, user_id, aksi, kategori, ip, status)
    VALUES (?, ?, ?, ?, ?, ?, 'Sukses')
  `);
  for (const l of seedLog) {
    insertLog.run(l.waktu, l.user, l.user_id, l.aksi, l.kategori, l.ip);
  }
}

module.exports = {
  db,
  getUserByUsername,
  getUserById,
  verifyCredentials,
  updatePassword,
  updateUserProfile,
  updateUserPasswordWithVerification,
  getAllPetugas,
  resetPetugasPassword,
  savePetugas,
  togglePetugasStatus,
  deletePetugas,
  // Kualitas Air
  getAllKualitasAir,
  getKualitasAirByPetugas,
  saveKualitasAir,
  deleteKualitasAir,

  // Log Aktivitas
  getAllLog,
  addLog
};
