/**
 * SERVER BACKEND AUTENTIKASI DAN ROUTING PDAM TIRTA KEUMEUNENG
 * Mendukung autentikasi berbasis role (Admin & User/Petugas) dari database SQLite
 */

const express = require('express');
const session = require('express-session');
const path = require('node:path');
const {
  verifyCredentials,
  updatePassword,
  getUserById,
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
} = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Body Parsers (Mendukung upload foto instrumen uji Base64 hingga 50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Session Configuration
app.use(
  session({
    name: 'pdam_session',
    secret: 'pdam_tirta_keumeuneng_secure_key_2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // Set true jika menggunakan HTTPS
      sameSite: 'lax',
      maxAge: 8 * 60 * 60 * 1000 // 8 jam
    }
  })
);

/* =========================================================
   MIDDLEWARE OTORISASI & PROTEKSI ROUTE
   ========================================================= */

// Middleware: Memeriksa apakah pengguna sudah login & akun aktif
function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    if (req.path.startsWith('/api/')) {
      return res.status(401).json({
        success: false,
        message: 'Sesi Anda telah berakhir atau belum login. Silakan login kembali.'
      });
    }
    return res.redirect('/login');
  }

  // Cek apakah akun dinonaktifkan di database
  const freshUser = getUserById(req.session.user.id);
  if (freshUser && freshUser.status === 'Nonaktif') {
    req.session.destroy(() => {});
    if (req.path.startsWith('/api/')) {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda telah dinonaktifkan oleh Administrator.'
      });
    }
    return res.redirect('/login?error=deactivated');
  }

  next();
}

// Middleware: Memeriksa role pengguna (Otorisasi Role) & akun aktif
function requireRole(allowedRoles) {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      if (req.path.startsWith('/api/')) {
        return res.status(401).json({
          success: false,
          message: 'Silakan login terlebih dahulu.'
        });
      }
      return res.redirect('/login');
    }

    // Cek apakah akun dinonaktifkan di database
    const freshUser = getUserById(req.session.user.id);
    if (freshUser && freshUser.status === 'Nonaktif') {
      req.session.destroy(() => {});
      if (req.path.startsWith('/api/')) {
        return res.status(403).json({
          success: false,
          message: 'Akun Anda telah dinonaktifkan oleh Administrator.'
        });
      }
      return res.redirect('/login?error=deactivated');
    }

    const userRole = req.session.user.role;
    if (!allowedRoles.includes(userRole)) {
      if (req.path.startsWith('/api/')) {
        return res.status(403).json({
          success: false,
          message: 'Akses ditolak: Anda tidak memiliki izin untuk mengakses fitur ini.'
        });
      }

      // Jika role user biasa mencoba mengakses admin dashboard lewat URL, redirect ke dashboard user
      if (userRole === 'user') {
        return res.redirect('/user/dashboard');
      }

      // Jika admin mencoba akses dashboard user, tetap diarahkan ke admin atau diizinkan
      return res.redirect('/admin/dashboard');
    }

    next();
  };
}

/* =========================================================
   PUBLIC ASSETS
   ========================================================= */

// Logo PDAM (publik)
app.get('/pdam.png', (req, res) => {
  res.sendFile(path.join(__dirname, 'pdam.png'));
});

// Aset statis untuk halaman login (CSS & JS)
app.get('/login/style.css', (req, res) => {
  res.sendFile(path.join(__dirname, 'login', 'style.css'));
});
app.get('/login/script.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'login', 'script.js'));
});
app.get('/login/pdam.png', (req, res) => {
  res.sendFile(path.join(__dirname, 'pdam.png'));
});
app.get('/login/facility-bg.jpg', (req, res) => {
  res.sendFile(path.join(__dirname, 'login', 'facility-bg.jpg'));
});
app.get('/admin/pdam.png', (req, res) => {
  res.sendFile(path.join(__dirname, 'pdam.png'));
});
app.get('/user/pdam.png', (req, res) => {
  res.sendFile(path.join(__dirname, 'pdam.png'));
});

/* =========================================================
   AUTHENTICATION API ENDPOINTS
   ========================================================= */

/**
 * POST /api/login
 * Validasi username dan password melalui backend & database
 * Menentukan redirect berdasarkan role pengguna di database
 */
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  // Validasi input
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return res.status(401).json({
      success: false,
      message: 'Username atau password salah.'
    });
  }

  // Verifikasi ke database menggunakan bcrypt
  const user = verifyCredentials(username, password);

  if (!user) {
    // Tidak mengungkapkan apakah username terdaftar atau tidak
    return res.status(401).json({
      success: false,
      message: 'Username atau password salah.'
    });
  }

  // Periksa apakah akun dinonaktifkan
  if (user.status === 'Nonaktif') {
    return res.status(403).json({
      success: false,
      message: 'Akun Anda telah dinonaktifkan oleh Administrator. Silakan hubungi admin.'
    });
  }

  // Simpan data user ke dalam sesi aman
  req.session.user = {
    id: user.id,
    username: user.username,
    role: user.role,
    nama: user.nama,
    nip: user.nip || '',
    divisi: user.divisi || '',
    status: user.status || 'Aktif'
  };

  // Tentukan URL tujuan otomatis berdasarkan role akun
  const redirectTarget = user.role === 'admin' ? '/admin/dashboard' : '/user/dashboard';

  return res.json({
    success: true,
    message: 'Login berhasil.',
    role: user.role,
    redirect: redirectTarget,
    user: {
      username: user.username,
      nama: user.nama,
      role: user.role
    }
  });
});

/**
 * GET /api/me
 * Mengambil informasi sesi aktif pengguna terautentikasi
 */
app.get('/api/me', (req, res) => {
  if (req.session && req.session.user) {
    const freshUser = getUserById(req.session.user.id);
    if (freshUser) {
      req.session.user = {
        id: freshUser.id,
        username: freshUser.username,
        role: freshUser.role,
        nama: freshUser.nama,
        nip: freshUser.nip || '',
        divisi: freshUser.divisi || '',
        email: freshUser.email || '',
        phone: freshUser.phone || ''
      };
    }
    return res.json({
      success: true,
      user: req.session.user
    });
  }
  return res.status(401).json({
    success: false,
    message: 'Tidak ada sesi aktif.'
  });
});

/**
 * POST /api/profile
 * Memperbarui biodata pengguna aktif (nama, username, email, no WhatsApp)
 */
app.post('/api/profile', requireAuth, (req, res) => {
  const { nama, username, email, phone } = req.body;
  const result = updateUserProfile(req.session.user.id, { nama, username, email, phone });

  if (!result.success) {
    return res.status(400).json(result);
  }

  // Sinkronkan data ke session aktif
  req.session.user.nama = result.user.nama;
  req.session.user.username = result.user.username;
  req.session.user.email = result.user.email || '';
  req.session.user.phone = result.user.phone || '';

  return res.json({
    success: true,
    message: result.message,
    user: req.session.user
  });
});

/**
 * POST /api/change-password
 * Memperbarui kata sandi pengguna dengan validasi kata sandi lama
 */
app.post('/api/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Kata sandi saat ini dan kata sandi baru wajib diisi.'
    });
  }

  if (confirmNewPassword && newPassword !== confirmNewPassword) {
    return res.status(400).json({
      success: false,
      message: 'Konfirmasi kata sandi baru tidak cocok.'
    });
  }

  const result = updateUserPasswordWithVerification(req.session.user.id, currentPassword, newPassword);

  if (!result.success) {
    return res.status(400).json(result);
  }

  return res.json({
    success: true,
    message: result.message
  });
});

/* =========================================================
   ADMINISTRATOR - OFFICER CREDENTIALS & MANAGEMENT APIS
   ========================================================= */

/**
 * GET /api/admin/petugas
 * Mengambil daftar seluruh petugas untuk admin (password tidak disertakan)
 */
app.get('/api/admin/petugas', requireRole(['admin']), (req, res) => {
  try {
    const list = getAllPetugas();
    return res.json({ success: true, petugas: list });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil data petugas: ' + err.message });
  }
});

/**
 * POST /api/admin/petugas
 * Menambah petugas baru atau memperbarui data petugas termasuk username & password
 */
app.post('/api/admin/petugas', requireRole(['admin']), (req, res) => {
  try {
    const { id, nama, username, password, nip, divisi, wa, status } = req.body;
    const result = savePetugas({ id, nama, username, password, nip, divisi, wa, status });
    if (!result.success) {
      return res.status(400).json(result);
    }
    const updatedList = getAllPetugas();
    return res.json({ success: true, message: result.message, petugas: updatedList });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal menyimpan petugas: ' + err.message });
  }
});

/**
 * POST /api/admin/petugas/:id/reset-password
 * Mereset password akun petugas oleh admin
 */
app.post('/api/admin/petugas/:id/reset-password', requireRole(['admin']), (req, res) => {
  try {
    const { newPassword } = req.body;
    const result = resetPetugasPassword(req.params.id, newPassword);
    if (!result.success) {
      return res.status(400).json(result);
    }

    // Catat audit trail log
    try {
      const pet = getUserById(req.params.id);
      const targetName = pet ? pet.nama : `ID #${req.params.id}`;
      const now = new Date();
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const waktu = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
      addLog({
        waktu,
        user: req.session.user.nama || 'Admin',
        user_id: req.session.user.id,
        aksi: `Mereset password petugas: ${targetName}`,
        kategori: 'Manajemen User',
        ip: req.ip || '-'
      });
    } catch (_) {}

    return res.json(result);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal mereset password: ' + err.message });
  }
});

/**
 * POST /api/admin/petugas/:id/toggle-status
 * Mengubah status aktif / nonaktif akun petugas
 */
app.post('/api/admin/petugas/:id/toggle-status', requireRole(['admin']), (req, res) => {
  try {
    const result = togglePetugasStatus(req.params.id);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal mengubah status: ' + err.message });
  }
});

/**
 * DELETE /api/admin/petugas/:id
 * Menghapus akun petugas dari sistem
 */
app.delete('/api/admin/petugas/:id', requireRole(['admin']), (req, res) => {
  try {
    const result = deletePetugas(req.params.id);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal menghapus petugas: ' + err.message });
  }
});

/* =========================================================
   KUALITAS AIR API ENDPOINTS
   ========================================================= */

/**
 * GET /api/kualitas-air
 * Admin: ambil semua data; Petugas: ambil data miliknya saja
 */
app.get('/api/kualitas-air', requireAuth, (req, res) => {
  try {
    const user = req.session.user;
    if (user.role === 'admin') {
      return res.json({ success: true, data: getAllKualitasAir() });
    } else {
      return res.json({ success: true, data: getKualitasAirByPetugas(user.id) });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil data kualitas air: ' + err.message });
  }
});

/**
 * POST /api/kualitas-air
 * Menyimpan data hasil uji kualitas air baru
 */
app.post('/api/kualitas-air', requireAuth, (req, res) => {
  try {
    const user = req.session.user;
    const { no_sample, waktu, lokasi, turbidity, tds, ph, temp, catatan, foto_turbidity, foto_tds, foto_ph, foto_temp } = req.body;
    const petugas = user.nama;
    const petugas_id = user.id;

    const result = saveKualitasAir({
      no_sample, waktu, lokasi,
      turbidity: parseFloat(turbidity),
      tds: parseFloat(tds),
      ph: parseFloat(ph),
      temp: parseFloat(temp),
      petugas, petugas_id, catatan,
      foto_turbidity, foto_tds, foto_ph, foto_temp
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    // Catat ke log
    addLog({
      waktu: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }),
      user: user.nama,
      user_id: user.id,
      aksi: `Input Hasil Uji Kualitas Air (${no_sample})`,
      kategori: 'Input Data',
      ip: req.ip
    });

    return res.json({ success: true, message: result.message, status: result.status });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal menyimpan data kualitas air: ' + err.message });
  }
});

/**
 * DELETE /api/kualitas-air/:id
 * Menghapus data kualitas air (hanya admin)
 */
app.delete('/api/kualitas-air/:id', requireRole(['admin']), (req, res) => {
  try {
    const result = deleteKualitasAir(req.params.id);
    if (!result.success) return res.status(400).json(result);
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal menghapus: ' + err.message });
  }
});



/* =========================================================
   LOG AKTIVITAS API ENDPOINTS
   ========================================================= */

/**
 * GET /api/log
 * Mengambil semua log aktivitas (hanya admin)
 */
app.get('/api/log', requireRole(['admin']), (req, res) => {
  try {
    return res.json({ success: true, data: getAllLog() });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal mengambil log: ' + err.message });
  }
});

/**
 * POST /api/log
 * Mencatat aktivitas pengguna ke database
 */
app.post('/api/log', requireAuth, (req, res) => {
  try {
    const user = req.session.user;
    const { aksi, kategori } = req.body;
    if (!aksi) return res.status(400).json({ success: false, message: 'Aksi tidak boleh kosong.' });

    const now = new Date();
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    const waktu = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')} WIB`;

    addLog({ waktu, user: user.nama, user_id: user.id, aksi, kategori: kategori || 'Sistem', ip: req.ip });
    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal menyimpan log: ' + err.message });
  }
});

/**
 * POST /api/logout & GET /logout
 * Hapus sesi autentikasi secara tuntas
 */
function handleLogout(req, res) {
  req.session.destroy((err) => {
    res.clearCookie('pdam_session');
    if (req.headers.accept && req.headers.accept.includes('application/json')) {
      return res.json({ success: true, redirect: '/login' });
    }
    return res.redirect('/login');
  });
}

app.post('/api/logout', handleLogout);
app.get('/logout', handleLogout);

/* =========================================================
   PROTECTED DASHBOARD PAGES & ASSETS
   ========================================================= */

// 1. Dashboard Admin (/admin/dashboard)
app.get('/admin/dashboard', requireRole(['admin']), (req, res) => {
  res.sendFile(path.join(__dirname, 'dasboard-admin', 'index.html'));
});

// Aset pendukung Admin Dashboard (CSS & JS terproteksi)
app.get('/admin/style.css', requireRole(['admin']), (req, res) => {
  res.sendFile(path.join(__dirname, 'dasboard-admin', 'style.css'));
});
app.get('/admin/script.js', requireRole(['admin']), (req, res) => {
  res.sendFile(path.join(__dirname, 'dasboard-admin', 'script.js'));
});

// 2. Dashboard User / Petugas (/user/dashboard)
app.get('/user/dashboard', requireRole(['user']), (req, res) => {
  res.sendFile(path.join(__dirname, 'dasboard-petugas', 'index.html'));
});

// Aset pendukung Petugas Dashboard (CSS & JS terproteksi)
app.get('/user/style.css', requireRole(['user']), (req, res) => {
  res.sendFile(path.join(__dirname, 'dasboard-petugas', 'style.css'));
});
app.get('/user/script.js', requireRole(['user']), (req, res) => {
  res.sendFile(path.join(__dirname, 'dasboard-petugas', 'script.js'));
});

// Perlindungan direktori statis dasboard-admin jika diakses via path lama
app.use('/dasboard-admin', (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  if (req.session.user.role !== 'admin') {
    return res.redirect('/user/dashboard');
  }
  if (req.path === '/' || req.path === '/index.html') {
    return res.redirect('/admin/dashboard');
  }
  next();
}, express.static(path.join(__dirname, 'dasboard-admin')));

// Perlindungan direktori statis dasboard-petugas jika diakses via path lama
app.use('/dasboard-petugas', (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.redirect('/login');
  }
  const freshUser = getUserById(req.session.user.id);
  if (freshUser && freshUser.status === 'Nonaktif') {
    req.session.destroy(() => {});
    return res.redirect('/login?error=deactivated');
  }
  if (req.path === '/' || req.path === '/index.html') {
    return res.redirect('/user/dashboard');
  }
  next();
}, express.static(path.join(__dirname, 'dasboard-petugas')));

/* =========================================================
   LOGIN & ROOT ROUTES
   ========================================================= */

// Halaman Login (/login)
app.get('/login', (req, res) => {
  // Jika sudah login, periksa apakah akun masih aktif
  if (req.session && req.session.user) {
    const freshUser = getUserById(req.session.user.id);
    if (freshUser && freshUser.status === 'Nonaktif') {
      req.session.destroy(() => {});
      return res.sendFile(path.join(__dirname, 'login', 'index.html'));
    }
    if (req.session.user.role === 'admin') {
      return res.redirect('/admin/dashboard');
    }
    return res.redirect('/user/dashboard');
  }
  res.sendFile(path.join(__dirname, 'login', 'index.html'));
});

// Root Route (/)
app.get('/', (req, res) => {
  if (req.session && req.session.user) {
    const freshUser = getUserById(req.session.user.id);
    if (freshUser && freshUser.status === 'Nonaktif') {
      req.session.destroy(() => {});
      return res.redirect('/login?error=deactivated');
    }
    if (req.session.user.role === 'admin') {
      return res.redirect('/admin/dashboard');
    }
    return res.redirect('/user/dashboard');
  }
  return res.redirect('/login');
});

// 404 Handler untuk route lainnya
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan.' });
  }
  res.redirect('/login');
});

// Jalankan Server jika dieksekusi langsung
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server PDAM Tirta Keumeuneng berjalan di http://localhost:${PORT}`);
    console.log(`Halaman Login: http://localhost:${PORT}/login`);
    console.log(`Dashboard Admin: http://localhost:${PORT}/admin/dashboard`);
    console.log(`Dashboard User: http://localhost:${PORT}/user/dashboard`);
  });
}

module.exports = app;
