/**
 * TEST SUITE AUTENTIKASI DAN OTORISASI ROLE PDAM
 */

const http = require('http');
const app = require('./server');

const testPort = 3001;
const server = app.listen(testPort, async () => {
  console.log(`Test server running on port ${testPort}`);

  try {
    let passed = 0;
    let failed = 0;

    function assert(desc, condition) {
      if (condition) {
        console.log(` [PASS] ${desc}`);
        passed++;
      } else {
        console.error(`❌ [FAIL] ${desc}`);
        failed++;
      }
    }

    function makeRequest({ path, method = 'GET', headers = {}, body = null }) {
      return new Promise((resolve, reject) => {
        const reqHeaders = { ...headers };
        let payload = null;
        if (body) {
          payload = JSON.stringify(body);
          reqHeaders['Content-Type'] = 'application/json';
          reqHeaders['Content-Length'] = Buffer.byteLength(payload);
        }

        const req = http.request(
          {
            hostname: '127.0.0.1',
            port: testPort,
            path,
            method,
            headers: reqHeaders
          },
          (res) => {
            let data = '';
            res.on('data', (chunk) => (data += chunk));
            res.on('end', () => {
              resolve({
                status: res.statusCode,
                headers: res.headers,
                body: data
              });
            });
          }
        );

        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
      });
    }

    console.log('\n--- 1. UJI AKSES TANPA LOGIN (PROTEKSI DASHBOARD) ---');
    const unauthAdmin = await makeRequest({ path: '/admin/dashboard' });
    assert(
      'Akses /admin/dashboard tanpa login diarahkan ke /login',
      unauthAdmin.status === 302 && unauthAdmin.headers.location === '/login'
    );

    const unauthUser = await makeRequest({ path: '/user/dashboard' });
    assert(
      'Akses /user/dashboard tanpa login diarahkan ke /login',
      unauthUser.status === 302 && unauthUser.headers.location === '/login'
    );

    const unauthApi = await makeRequest({ path: '/api/me' });
    assert(
      'Akses /api/me tanpa login mengembalikan 401 Unauthorized',
      unauthApi.status === 401
    );

    console.log('\n--- 2. UJI KREDENSIAL SALAH ---');
    const wrongUser = await makeRequest({
      path: '/api/login',
      method: 'POST',
      body: { username: 'tidak_ada', password: 'password123' }
    });
    const wrongUserJson = JSON.parse(wrongUser.body);
    assert('Username tidak terdaftar ditolak (status 401)', wrongUser.status === 401);
    assert(
      'Pesan penolakan generik: "Username atau password salah."',
      wrongUserJson.message === 'Username atau password salah.'
    );

    const wrongPass = await makeRequest({
      path: '/api/login',
      method: 'POST',
      body: { username: 'admin', password: 'passwordSalah' }
    });
    const wrongPassJson = JSON.parse(wrongPass.body);
    assert('Password salah ditolak (status 401)', wrongPass.status === 401);
    assert(
      'Pesan penolakan generik untuk password salah: "Username atau password salah."',
      wrongPassJson.message === 'Username atau password salah.'
    );

    console.log('\n--- 3. UJI LOGIN ADMIN & AKSES ROLE ADMIN ---');
    const adminLogin = await makeRequest({
      path: '/api/login',
      method: 'POST',
      body: { username: 'admin', password: 'admin123' }
    });
    const adminLoginJson = JSON.parse(adminLogin.body);
    const adminCookie = adminLogin.headers['set-cookie']
      ? adminLogin.headers['set-cookie'][0].split(';')[0]
      : '';

    assert('Login admin berhasil (status 200)', adminLogin.status === 200 && adminLoginJson.success);
    assert('Role akun admin terdeteksi sebagai "admin"', adminLoginJson.role === 'admin');
    assert('Redirect otomatis admin mengarah ke /admin/dashboard', adminLoginJson.redirect === '/admin/dashboard');

    const adminAccess = await makeRequest({
      path: '/admin/dashboard',
      headers: { Cookie: adminCookie }
    });
    assert('Admin yang sudah login dapat mengakses /admin/dashboard (status 200)', adminAccess.status === 200);

    console.log('\n--- 4. UJI LOGIN USER (PETUGAS) & PENGALIHAN DASHBOARD ---');
    const userLogin = await makeRequest({
      path: '/api/login',
      method: 'POST',
      body: { username: 'petugas', password: 'pdam1234' }
    });
    const userLoginJson = JSON.parse(userLogin.body);
    const userCookie = userLogin.headers['set-cookie']
      ? userLogin.headers['set-cookie'][0].split(';')[0]
      : '';

    assert('Login petugas berhasil (status 200)', userLogin.status === 200 && userLoginJson.success);
    assert('Role akun user terdeteksi sebagai "user"', userLoginJson.role === 'user');
    assert('Redirect otomatis user mengarah ke /user/dashboard', userLoginJson.redirect === '/user/dashboard');

    const userAccess = await makeRequest({
      path: '/user/dashboard',
      headers: { Cookie: userCookie }
    });
    assert('User yang sudah login dapat mengakses /user/dashboard (status 200)', userAccess.status === 200);

    console.log('\n--- 5. UJI PROTEKSI ROLE: USER MENCOBA AKSES ADMIN DASHBOARD LEWAT URL ---');
    const userAccessAdmin = await makeRequest({
      path: '/admin/dashboard',
      headers: { Cookie: userCookie }
    });
    assert(
      'User dilarang mengakses /admin/dashboard dan dialihkan ke /user/dashboard',
      userAccessAdmin.status === 302 && userAccessAdmin.headers.location === '/user/dashboard'
    );

    console.log('\n--- 6. UJI LOGOUT & PENGHANCURAN SESI ---');
    const logoutRes = await makeRequest({
      path: '/api/logout',
      method: 'POST',
      headers: { Cookie: adminCookie, Accept: 'application/json' }
    });
    assert('Logout API berhasil', logoutRes.status === 200);

    const postLogoutAccess = await makeRequest({
      path: '/admin/dashboard',
      headers: { Cookie: adminCookie }
    });
    assert(
      'Setelah logout, akses /admin/dashboard kembali diarahkan ke /login',
      postLogoutAccess.status === 302 && postLogoutAccess.headers.location === '/login'
    );

    console.log(`\n========================================`);
    console.log(`HASIL PENGUJIAN: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    server.close();
    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('Test error:', err);
    server.close();
    process.exit(1);
  }
});
