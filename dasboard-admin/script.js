/**
 * DASHBOARD ADMIN LOGIC
 * Sistem Pelaporan Kualitas Air Produksi — Perumda Air Minum Kota Langsa
 * (PDAM Tirta Keumeuneng)
 */

document.addEventListener('DOMContentLoaded', () => {

  /* =========================================================
     0. VALIDASI SESI PENGGUNA & ROLE ADMIN
     ========================================================= */
  let currentUser = null;

  function syncUserDataToUI(user) {
    if (!user) return;
    const adminFullName = document.getElementById('adminFullName');
    const adminUsername = document.getElementById('adminUsername');
    const adminEmail = document.getElementById('adminEmail');
    const adminPhone = document.getElementById('adminPhone');

    if (adminFullName) adminFullName.value = user.nama || '';
    if (adminUsername) adminUsername.value = user.username || '';
    if (adminEmail) adminEmail.value = user.email || '';
    if (adminPhone) adminPhone.value = user.phone || '';

    const profileCardName = document.getElementById('profileCardName');
    const profileCardUsername = document.getElementById('profileCardUsername');
    const profileCardNip = document.getElementById('profileCardNip');
    const profileCardDivisi = document.getElementById('profileCardDivisi');
    const userNameSm = document.querySelector('.user-name-sm');
    const userNameSidebar = document.querySelector('.sidebar-user .user-name');

    if (profileCardName) profileCardName.textContent = user.nama || 'Administrator';
    if (profileCardUsername) profileCardUsername.textContent = user.username || 'admin';
    if (profileCardNip && user.nip) profileCardNip.textContent = user.nip;
    if (profileCardDivisi && user.divisi) profileCardDivisi.textContent = user.divisi;
    if (userNameSm) userNameSm.textContent = user.nama ? user.nama.split(',')[0].trim() : 'Admin Utama';
    if (userNameSidebar) userNameSidebar.textContent = user.nama || 'Administrator Utama';
  }

  fetch('/api/me')
    .then(res => {
      if (!res.ok) {
        window.location.href = '/login';
        return null;
      }
      return res.json();
    })
    .then(data => {
      if (!data || !data.user || data.user.role !== 'admin') {
        window.location.href = '/login';
        return;
      }
      currentUser = data.user;
      syncUserDataToUI(currentUser);
    })
    .catch(() => {
      window.location.href = '/login';
    });

  /* =========================================================
     1. INITIAL DUMMY DATA STATE
     ========================================================= */

  // Data Petugas (akan di-refresh dari API saat halaman section petugas aktif)
  let dataPetugas = [
    { id: 1, nama: 'Ahmad Fauzi, S.Si.', username: 'petugas', nip: '19890412 201503 1 002', divisi: 'Petugas', wa: '081269348123', status: 'Aktif', lastLogin: 'Aktif baru saja' },
    { id: 2, nama: 'Muhammad Rian, A.Md.', username: 'rian', nip: '19920824 201801 1 004', divisi: 'Petugas', wa: '085277123991', status: 'Aktif', lastLogin: 'Aktif baru saja' },
    { id: 3, nama: 'Siti Nurhaliza, S.T.', username: 'siti', nip: '19941105 202012 2 001', divisi: 'Petugas', wa: '082165438810', status: 'Aktif', lastLogin: 'Aktif baru saja' },
    { id: 4, nama: 'Herman Syahputra', username: 'herman', nip: '19870315 201402 1 001', divisi: 'Petugas', wa: '081370912234', status: 'Aktif', lastLogin: 'Aktif baru saja' },
    { id: 5, nama: 'Dedi Kurniawan', username: 'dedi', nip: '19900210 201604 1 003', divisi: 'Petugas', wa: '085361224578', status: 'Aktif', lastLogin: 'Aktif baru saja' },
    { id: 6, nama: 'Cut Putri Wahyuni, A.Md.', username: 'cutputri', nip: '19960719 202203 2 005', divisi: 'Petugas', wa: '081260889123', status: 'Aktif', lastLogin: 'Aktif baru saja' },
    { id: 7, nama: 'Zulkifli', username: 'zulkifli', nip: '19850508 201201 1 002', divisi: 'Petugas', wa: '085298110045', status: 'Aktif', lastLogin: 'Aktif baru saja' },
    { id: 8, nama: 'Bambang Irawan', username: 'bambang', nip: '19910930 201703 1 006', divisi: 'Petugas', wa: '082276543119', status: 'Nonaktif', lastLogin: 'Aktif baru saja' },
  ];

  // Fungsi load data petugas dari server
  function loadPetugasFromServer() {
    fetch('/api/admin/petugas')
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.petugas)) {
          dataPetugas = data.petugas;
          renderPetugasTable();
        }
      })
      .catch(() => { /* gunakan data dummy jika server tidak tersedia */ });
  }

  // Data Kualitas Air — akan di-load dari server
  let dataKualitas = [];

  // Fungsi load data kualitas air dari server
  function loadKualitasFromServer(callback) {
    fetch('/api/kualitas-air')
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          dataKualitas = data.data;
          if (callback) callback();
          else {
            renderOverviewTable();
            renderKualitasTable();
          }
        }
      })
      .catch(() => { /* gunakan data yang sudah ada jika server error */ });
  }



  // Data Log Aktivitas — akan di-load dari server
  let dataLog = [];

  // Fungsi load log dari server
  function loadLogFromServer(callback) {
    fetch('/api/log')
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          dataLog = data.data;
          if (callback) callback();
          else renderLogTable();
        }
      })
      .catch(() => {});
  }

  /* =========================================================
     2. NAVIGATION & TAB SWITCHING
     ========================================================= */
  const navLinks = document.querySelectorAll('.sidebar-nav .nav-link:not(.nav-link-logout)');
  const contentSections = document.querySelectorAll('.content-section');
  const currentSectionTitle = document.getElementById('currentSectionTitle');
  const sidebar = document.getElementById('sidebar');
  const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
  const sidebarCloseBtn = document.getElementById('sidebarCloseBtn');

  function switchSection(targetSectionId, linkEl = null) {
    // Hide all sections
    contentSections.forEach(sec => sec.classList.remove('active'));

    // Show target section
    const targetSection = document.getElementById(targetSectionId);
    if (targetSection) {
      targetSection.classList.add('active');
    }

    // Update active nav-link
    navLinks.forEach(link => link.classList.remove('active'));
    if (linkEl) {
      linkEl.classList.add('active');
      const text = linkEl.querySelector('.nav-text').textContent;
      currentSectionTitle.textContent = text;
    } else {
      // Find matching link
      const matchingLink = Array.from(navLinks).find(l => l.getAttribute('data-target') === targetSectionId);
      if (matchingLink) {
        matchingLink.classList.add('active');
        currentSectionTitle.textContent = matchingLink.querySelector('.nav-text').textContent;
      }
    }

    // Close mobile sidebar if open
    sidebar.classList.remove('mobile-open');

    // Scroll to top of content
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetSectionId = link.getAttribute('data-target');
      switchSection(targetSectionId, link);
    });
  });

  // Handle in-page jump buttons (e.g. "Lihat Semua Riwayat")
  document.querySelectorAll('.nav-quick-jump').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      switchSection(target);
    });
  });

  // Mobile sidebar toggle
  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener('click', () => {
      sidebar.classList.add('mobile-open');
    });
  }

  if (sidebarCloseBtn) {
    sidebarCloseBtn.addEventListener('click', () => {
      sidebar.classList.remove('mobile-open');
    });
  }

  /* =========================================================
     3. LIVE CLOCK (WIB)
     ========================================================= */
  const clockDisplay = document.getElementById('clockDisplay');
  function updateLiveClock() {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const d = now.getDate();
    const m = months[now.getMonth()];
    const y = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    if (clockDisplay) {
      clockDisplay.textContent = `${d} ${m} ${y} • ${hh}:${mm}:${ss} WIB`;
    }
  }
  setInterval(updateLiveClock, 1000);
  updateLiveClock();

  /* =========================================================
     4. TOAST NOTIFICATIONS HELPER
     ========================================================= */
  const toastContainer = document.getElementById('toastContainer');
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${message}</span>
      <button style="background:none; border:none; color:inherit; cursor:pointer; font-size:16px;">&times;</button>
    `;
    const closeBtn = toast.querySelector('button');
    closeBtn.addEventListener('click', () => toast.remove());

    toastContainer.appendChild(toast);
    setTimeout(() => {
      if (toast.parentElement) toast.remove();
    }, 4000);
  }

  /* =========================================================
     5. NOTIFICATION DROPDOWN TOGGLE
     ========================================================= */
  const notifBellBtn = document.getElementById('notifBellBtn');
  const notifDropdown = document.getElementById('notifDropdown');
  const markAllReadBtn = document.getElementById('markAllReadBtn');

  if (notifBellBtn && notifDropdown) {
    notifBellBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!notifDropdown.contains(e.target) && e.target !== notifBellBtn) {
        notifDropdown.classList.add('hidden');
      }
    });
  }

  if (markAllReadBtn) {
    markAllReadBtn.addEventListener('click', () => {
      document.querySelectorAll('.notif-item').forEach(item => item.classList.remove('unread'));
      const badge = document.querySelector('.notif-badge');
      if (badge) badge.style.display = 'none';
      showToast('Semua notifikasi telah ditandai dibaca.');
    });
  }

  /* =========================================================
     6. SVG PARAMETER TREND CHART LOGIC
     ========================================================= */
  const chartTabs = document.querySelectorAll('.chart-tab');
  const chartLine = document.getElementById('chartLine');
  const chartArea = document.getElementById('chartArea');
  const chartPointsGroup = document.getElementById('chartPoints');

  const chartDatasets = {
    turbidity: {
      unit: 'NTU',
      color: '#00a8ff',
      values: [1.65, 1.45, 1.38, 1.25, 1.30, 1.42, 1.35],
      // Y-axis normalized coordinates for SVG (viewBox 0 0 700 240, plotting area Y between 40 and 190)
      coords: [
        { x: 75, y: 150 }, { x: 175, y: 135 }, { x: 275, y: 130 },
        { x: 375, y: 110 }, { x: 475, y: 115 }, { x: 575, y: 132 }, { x: 650, y: 125 }
      ]
    },
    ph: {
      unit: 'pH',
      color: '#10b981',
      values: [7.18, 7.22, 7.24, 7.30, 7.25, 7.20, 7.22],
      coords: [
        { x: 75, y: 130 }, { x: 175, y: 122 }, { x: 275, y: 118 },
        { x: 375, y: 105 }, { x: 475, y: 115 }, { x: 575, y: 125 }, { x: 650, y: 120 }
      ]
    },
    tds: {
      unit: 'mg/L',
      color: '#f59e0b',
      values: [150, 146, 142, 138, 140, 144, 141],
      coords: [
        { x: 75, y: 140 }, { x: 175, y: 130 }, { x: 275, y: 122 },
        { x: 375, y: 110 }, { x: 475, y: 116 }, { x: 575, y: 126 }, { x: 650, y: 120 }
      ]
    },
    temp: {
      unit: '°C',
      color: '#ec4899',
      values: [26.8, 27.2, 27.6, 28.1, 27.9, 27.4, 27.1],
      coords: [
        { x: 75, y: 160 }, { x: 175, y: 145 }, { x: 275, y: 130 },
        { x: 375, y: 95 }, { x: 475, y: 110 }, { x: 575, y: 135 }, { x: 650, y: 150 }
      ]
    }
  };

  function renderChart(paramKey) {
    const data = chartDatasets[paramKey];
    if (!data || !chartLine || !chartArea) return;

    const coords = data.coords;
    let pathD = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      // Smooth curve approximation
      const prev = coords[i - 1];
      const curr = coords[i];
      const cx1 = prev.x + (curr.x - prev.x) / 2;
      const cy1 = prev.y;
      const cx2 = prev.x + (curr.x - prev.x) / 2;
      const cy2 = curr.y;
      pathD += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${curr.x} ${curr.y}`;
    }

    chartLine.setAttribute('d', pathD);
    chartLine.setAttribute('stroke', data.color);

    // Area path (closed to bottom baseline y=200)
    const areaD = `${pathD} L ${coords[coords.length - 1].x} 200 L ${coords[0].x} 200 Z`;
    chartArea.setAttribute('d', areaD);

    // Render points and tooltips
    if (chartPointsGroup) {
      chartPointsGroup.innerHTML = '';
      coords.forEach((pt, index) => {
        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', pt.x);
        circle.setAttribute('cy', pt.y);
        circle.setAttribute('r', '5');
        circle.setAttribute('fill', '#ffffff');
        circle.setAttribute('stroke', data.color);
        circle.setAttribute('stroke-width', '3');
        circle.style.cursor = 'pointer';

        // Text label
        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', pt.x);
        text.setAttribute('y', pt.y - 12);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('fill', '#ffffff');
        text.setAttribute('font-size', '11');
        text.setAttribute('font-weight', '700');
        text.textContent = `${data.values[index]} ${data.unit}`;

        chartPointsGroup.appendChild(circle);
        chartPointsGroup.appendChild(text);
      });
    }
  }

  chartTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      chartTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const param = tab.getAttribute('data-param');
      renderChart(param);
    });
  });

  // Render initial chart
  renderChart('turbidity');

  /* =========================================================
     7. RENDER TABLES: OVERVIEW, KUALITAS AIR, PETUGAS, LOG
     ========================================================= */

  // A. Render Recent Table in Overview
  const overviewRecentTableBody = document.getElementById('overviewRecentTableBody');
  function renderOverviewTable() {
    if (!overviewRecentTableBody) return;
    overviewRecentTableBody.innerHTML = '';
    dataKualitas.slice(0, 4).forEach(item => {
      const tr = document.createElement('tr');
      const isNormal = item.status === 'Memenuhi Baku Mutu';
      tr.innerHTML = `
        <td><strong class="text-white">${item.waktu}</strong></td>
        <td>${item.lokasi}</td>
        <td><span class="badge ${item.turbidity <= 3.0 ? 'badge-count' : 'badge-warning'}">${item.turbidity} NTU</span></td>
        <td>${item.tds} mg/L</td>
        <td>${item.ph}</td>
        <td>${item.temp} °C</td>
        <td>${item.petugas}</td>
        <td>
          <span class="status-pill ${isNormal ? 'success' : 'warning'}">
            ${isNormal ? '✓ Memenuhi Baku' : '⚠ Anomali Air'}
          </span>
        </td>
        <td>
          <button type="button" class="btn btn-sm btn-outline btn-detail-kualitas" data-sample="${item.no}">
            Detail
          </button>
        </td>
      `;
      overviewRecentTableBody.appendChild(tr);
    });
    attachDetailModalEvents();
  }

  // B. Render Riwayat Kualitas Air Table
  const kualitasTableBody = document.getElementById('kualitasTableBody');
  const searchKualitasInput = document.getElementById('searchKualitasInput');
  const filterLokasiSampling = document.getElementById('filterLokasiSampling');
  const filterStatusMutu = document.getElementById('filterStatusMutu');
  const filterRentangWaktu = document.getElementById('filterRentangWaktu');

  // ── Parsing waktu format "28 Okt 2026, 06:00 WIB"
  const BULAN_MAP = { Jan:0, Feb:1, Mar:2, Apr:3, Mei:4, Jun:5, Jul:6, Agu:7, Sep:8, Okt:9, Nov:10, Des:11 };
  function parseWaktuStr(waktuStr) {
    try {
      const match = waktuStr.match(/(\d+)\s+(\w+)\s+(\d{4})/);
      if (!match) return null;
      const d = parseInt(match[1]);
      const m = BULAN_MAP[match[2]];
      const y = parseInt(match[3]);
      if (m === undefined) return null;
      return new Date(y, m, d);
    } catch { return null; }
  }

  // ── Mendapatkan batas tanggal berdasarkan rentang
  function getDateRange(rentang) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    switch (rentang) {
      case 'harian':
        return { from: startOfDay, to: new Date(startOfDay.getTime() + 86400000 - 1) };
      case 'mingguan': {
        const from = new Date(startOfDay);
        from.setDate(from.getDate() - 6);
        return { from, to: new Date(startOfDay.getTime() + 86400000 - 1) };
      }
      case 'bulanan':
        return {
          from: new Date(now.getFullYear(), now.getMonth(), 1),
          to: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59)
        };
      case 'tahunan':
        return {
          from: new Date(now.getFullYear(), 0, 1),
          to: new Date(now.getFullYear(), 11, 31, 23, 59, 59)
        };
      default:
        return null;
    }
  }

  // ── Filter data berdasarkan rentang waktu
  function filterByDateRange(data, rentang, fromDate, toDate) {
    if (rentang === 'all' && !fromDate && !toDate) return data;
    let range = null;
    if (rentang && rentang !== 'all') range = getDateRange(rentang);
    else if (fromDate && toDate) range = { from: fromDate, to: toDate };
    if (!range) return data;
    return data.filter(item => {
      const d = parseWaktuStr(item.waktu);
      if (!d) return true; // data lama tanpa tanggal bisa lolos
      return d >= range.from && d <= range.to;
    });
  }

  // ── Label rentang waktu untuk nama file
  function getRangeLabel(rentang) {
    switch (rentang) {
      case 'harian': {
        const now = new Date();
        return `Harian_${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
      }
      case 'mingguan': return `Mingguan_${new Date().toISOString().slice(0,10)}`;
      case 'bulanan': {
        const now = new Date();
        return `Bulanan_${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
      }
      case 'tahunan': return `Tahunan_${new Date().getFullYear()}`;
      default: return new Date().toISOString().slice(0, 10);
    }
  }


  function renderKualitasTable() {
    if (!kualitasTableBody) return;
    const query = searchKualitasInput ? searchKualitasInput.value.toLowerCase() : '';
    const lokasiFilter = filterLokasiSampling ? filterLokasiSampling.value : 'all';
    const statusFilter = filterStatusMutu ? filterStatusMutu.value : 'all';
    const rentangFilter = filterRentangWaktu ? filterRentangWaktu.value : 'all';

    kualitasTableBody.innerHTML = '';
    let filtered = dataKualitas.filter(item => {
      const cleanQuery = query.replace(/\s+/g, '');
      const matchQuery = item.no.toLowerCase().includes(query) ||
                         item.lokasi.toLowerCase().includes(query) ||
                         item.lokasi.toLowerCase().replace(/\s+/g, '').includes(cleanQuery) ||
                         item.petugas.toLowerCase().includes(query) ||
                         item.waktu.toLowerCase().includes(query);
      const matchLokasi = (lokasiFilter === 'all') || 
                          item.lokasi.includes(lokasiFilter) ||
                          item.lokasi.toLowerCase().replace(/\s+/g, '') === lokasiFilter.toLowerCase().replace(/\s+/g, '');
      const matchStatus = (statusFilter === 'all') || item.status === statusFilter;
      return matchQuery && matchLokasi && matchStatus;
    });

    // Filter berdasarkan rentang waktu
    filtered = filterByDateRange(filtered, rentangFilter, null, null);

    if (filtered.length === 0) {
      kualitasTableBody.innerHTML = `<tr><td colspan="11" style="text-align:center; padding:30px; color:var(--text-muted);">Tidak ada data riwayat yang cocok.</td></tr>`;
      return;
    }

    filtered.forEach(item => {
      const tr = document.createElement('tr');
      const isNormal = item.status === 'Memenuhi Baku Mutu';
      tr.innerHTML = `
        <td><strong style="color:var(--cyan-accent);">${item.no}</strong></td>
        <td>${item.waktu}</td>
        <td>${item.lokasi}</td>
        <td><strong>${item.turbidity}</strong> NTU</td>
        <td>${item.tds} mg/L</td>
        <td>${item.ph}</td>
        <td>${item.temp} °C</td>
        <td>${item.petugas}</td>
        <td>
          <span style="display:inline-flex; align-items:center; gap:4px; color:var(--cyan-accent); font-size:12px; cursor:pointer;" class="btn-detail-kualitas" data-sample="${item.no}">
            📷 Lihat Foto
          </span>
        </td>
        <td>
          <span class="status-pill ${isNormal ? 'success' : 'warning'}">
            ${isNormal ? '✓ Memenuhi' : '⚠ Anomali'}
          </span>
        </td>
        <td>
          <div class="action-btns">
            <button type="button" class="btn-icon btn-detail-kualitas" title="Lihat Hasil Lengkap" data-sample="${item.no}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
            </button>
            <button type="button" class="btn-icon btn-delete-kualitas" title="Hapus Data Sampel" data-id="${item.id}" data-sample="${item.no}" style="color:#ef4444;">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;
      kualitasTableBody.appendChild(tr);
    });
    attachDetailModalEvents();
    attachKualitasDeleteEvents();
  }

  // Filter Event Listeners for Kualitas Air
  if (searchKualitasInput) searchKualitasInput.addEventListener('input', renderKualitasTable);
  if (filterLokasiSampling) filterLokasiSampling.addEventListener('change', renderKualitasTable);
  if (filterStatusMutu) filterStatusMutu.addEventListener('change', renderKualitasTable);
  if (filterRentangWaktu) filterRentangWaktu.addEventListener('change', renderKualitasTable);

  // C. Render Petugas Table
  const petugasTableBody = document.getElementById('petugasTableBody');
  const searchPetugasInput = document.getElementById('searchPetugasInput');
  const filterDivisiPetugas = document.getElementById('filterDivisiPetugas');
  const filterStatusPetugas = document.getElementById('filterStatusPetugas');
  const badgePetugasCount = document.getElementById('badgePetugasCount');

  function renderPetugasTable() {
    if (!petugasTableBody) return;
    const query = searchPetugasInput ? searchPetugasInput.value.toLowerCase() : '';
    const divisiFilter = filterDivisiPetugas ? filterDivisiPetugas.value : 'all';
    const statusFilter = filterStatusPetugas ? filterStatusPetugas.value : 'all';

    petugasTableBody.innerHTML = '';
    const filtered = dataPetugas.filter(p => {
      const usernameVal = (p.username || '').toLowerCase();
      const matchQuery = p.nama.toLowerCase().includes(query) ||
                         (p.nip || '').toLowerCase().includes(query) ||
                         (p.wa || '').includes(query) ||
                         usernameVal.includes(query);
      const matchDivisi = (divisiFilter === 'all') || p.divisi === divisiFilter;
      const matchStatus = (statusFilter === 'all') || p.status === statusFilter;
      return matchQuery && matchDivisi && matchStatus;
    });

    if (badgePetugasCount) {
      badgePetugasCount.textContent = dataPetugas.filter(p => p.status === 'Aktif').length;
    }

    if (filtered.length === 0) {
      petugasTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding:30px; color:var(--text-muted);">Tidak ada petugas yang cocok dengan pencarian.</td></tr>`;
      return;
    }

    filtered.forEach((p) => {
      const tr = document.createElement('tr');
      const isAktif = p.status === 'Aktif';
      tr.innerHTML = `
        <td>
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width:36px; height:36px; border-radius:8px; background:rgba(0,168,255,0.15); color:var(--cyan-accent); display:flex; align-items:center; justify-content:center; font-weight:800; font-size:13px; flex-shrink:0;">
              ${p.nama.charAt(0)}
            </div>
            <strong>${p.nama}</strong>
          </div>
        </td>
        <td style="font-size:12px; color:var(--text-muted);">${p.nip || '-'}</td>
        <td>${p.divisi || '-'}</td>
        <td>
          <span style="display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:6px;background:rgba(0,168,255,0.1);color:var(--cyan-accent);font-size:12px;font-weight:700;letter-spacing:0.3px;">
            <svg xmlns="http://www.w3.org/2000/svg" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            @${p.username || '-'}
          </span>
        </td>
        <td>
          ${p.wa && p.wa !== '-'
            ? `<a href="https://wa.me/${(p.wa||'').replace(/^0/, '62')}" target="_blank" style="color:var(--cyan-accent); text-decoration:none;">${p.wa}</a>`
            : `<span style="color:var(--text-muted)">-</span>`
          }
        </td>
        <td>
          <span class="status-pill ${isAktif ? 'success' : 'danger'}">
            ${isAktif ? 'Aktif' : 'Nonaktif'}
          </span>
        </td>
        <td>
          <div class="action-btns">
            <button type="button" class="btn-icon btn-reset-pass" title="Reset Password" data-id="${p.id}" data-nama="${p.nama}" data-username="${p.username}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="7.5" cy="15.5" r="5.5"></circle><path d="m21 2-9.6 9.6"></path><path d="m15.5 7.5 3 3"></path></svg>
            </button>
            <button type="button" class="btn-icon btn-edit-petugas" title="Edit Profil Petugas" data-id="${p.id}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>
            </button>
            <button type="button" class="btn-icon ${isAktif ? 'warning' : 'success'} btn-toggle-status" title="${isAktif ? 'Nonaktifkan' : 'Aktifkan'}" data-id="${p.id}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line></svg>
            </button>
            <button type="button" class="btn-icon danger btn-delete-petugas" title="Hapus Petugas" data-id="${p.id}">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;
      petugasTableBody.appendChild(tr);
    });

    attachPetugasActionEvents();
  }

  if (searchPetugasInput) searchPetugasInput.addEventListener('input', renderPetugasTable);
  if (filterDivisiPetugas) filterDivisiPetugas.addEventListener('change', renderPetugasTable);
  if (filterStatusPetugas) filterStatusPetugas.addEventListener('change', renderPetugasTable);



  // E. Render Log Aktivitas Table
  const logTableBody = document.getElementById('logTableBody');
  const searchLogInput = document.getElementById('searchLogInput');
  const filterKategoriLog = document.getElementById('filterKategoriLog');

  function renderLogTable() {
    if (!logTableBody) return;
    const query = searchLogInput ? searchLogInput.value.toLowerCase() : '';
    const katFilter = filterKategoriLog ? filterKategoriLog.value : 'all';

    logTableBody.innerHTML = '';
    const filtered = dataLog.filter(l => {
      const matchQuery = l.user.toLowerCase().includes(query) ||
                         l.aksi.toLowerCase().includes(query) ||
                         l.ip.includes(query);
      const matchKat = (katFilter === 'all') || l.kategori === katFilter;
      return matchQuery && matchKat;
    });

    if (filtered.length === 0) {
      logTableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; padding:30px; color:var(--text-muted);">Tidak ada riwayat log yang ditemukan.</td></tr>`;
      return;
    }

    filtered.forEach(l => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${l.waktu}</td>
        <td><strong>${l.user}</strong></td>
        <td>${l.aksi}</td>
        <td><span class="badge badge-count">${l.kategori}</span></td>
        <td><code>${l.ip}</code></td>
        <td><span class="status-pill success">✓ ${l.status}</span></td>
      `;
      logTableBody.appendChild(tr);
    });
  }

  if (searchLogInput) searchLogInput.addEventListener('input', renderLogTable);
  if (filterKategoriLog) filterKategoriLog.addEventListener('change', renderLogTable);

  function logActivity(aksi, kategori) {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const timeStr = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
    
    // Simpan ke database via API
    fetch('/api/log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aksi, kategori })
    }).then(r => r.json()).then(data => {
      if (data.success) {
        // Reload log dari server agar tabel terupdate
        loadLogFromServer(() => renderLogTable());
      }
    }).catch(() => {
      // Fallback: tambah ke array lokal saja
      dataLog.unshift({
        waktu: timeStr,
        user: currentUser ? currentUser.nama : 'Admin Utama',
        aksi,
        kategori,
        ip: '-',
        status: 'Sukses'
      });
      renderLogTable();
    });
  }

  /* =========================================================
     8. MODAL HANDLERS & INTERACTIONS
     ========================================================= */

  // Generic Modal Close Handlers
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay').classList.add('hidden');
    });
  });

  document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });
  });

  // A. MODAL PETUGAS (ADD / EDIT)
  const modalPetugas = document.getElementById('modalPetugas');
  const btnTambahPetugas = document.getElementById('btnTambahPetugas');
  const formPetugas = document.getElementById('formPetugas');
  const modalPetugasTitle = document.getElementById('modalPetugasTitle');
  const petugasIndexEdit = document.getElementById('petugasIndexEdit');
  const inputNamaPetugas = document.getElementById('inputNamaPetugas');
  const inputNipPetugas = document.getElementById('inputNipPetugas');
  const inputDivisiPetugas = document.getElementById('inputDivisiPetugas');
  const inputWaPetugas = document.getElementById('inputWaPetugas');
  const inputStatusPetugas = document.getElementById('inputStatusPetugas');
  const inputUsernamePetugas = document.getElementById('inputUsernamePetugas');
  const inputPasswordPetugas = document.getElementById('inputPasswordPetugas');
  const toggleModalPassPetugas = document.getElementById('toggleModalPassPetugas');

  // Toggle show/hide password di modal
  if (toggleModalPassPetugas && inputPasswordPetugas) {
    toggleModalPassPetugas.addEventListener('click', () => {
      const isVisible = inputPasswordPetugas.type === 'text';
      inputPasswordPetugas.type = isVisible ? 'password' : 'text';
      const icon = document.getElementById('iconEyeModal');
      if (icon) {
        icon.innerHTML = isVisible
          ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>'
          : '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>';
      }
    });
  }

  if (btnTambahPetugas) {
    btnTambahPetugas.addEventListener('click', () => {
      modalPetugasTitle.textContent = 'Tambah Petugas Baru';
      petugasIndexEdit.value = '-1';
      formPetugas.reset();
      const wrapperPass = document.getElementById('wrapperPasswordPetugas');
      if (wrapperPass) wrapperPass.style.display = 'block';
      if (inputPasswordPetugas) { inputPasswordPetugas.value = 'pdam1234'; inputPasswordPetugas.type = 'password'; inputPasswordPetugas.required = true; }
      if (inputUsernamePetugas) inputUsernamePetugas.value = '';
      modalPetugas.classList.remove('hidden');
    });
  }

  if (formPetugas) {
    formPetugas.addEventListener('submit', (e) => {
      e.preventDefault();
      const idEdit = parseInt(petugasIndexEdit.value);
      const nama = inputNamaPetugas.value.trim();
      const nip = inputNipPetugas.value.trim();
      const divisi = inputDivisiPetugas.value;
      const wa = inputWaPetugas.value.trim();
      const status = inputStatusPetugas.value;
      const username = inputUsernamePetugas ? inputUsernamePetugas.value.trim() : '';
      const password = inputPasswordPetugas ? inputPasswordPetugas.value.trim() : '';

      if (!username) {
        showToast('Username petugas tidak boleh kosong!', 'danger');
        if (inputUsernamePetugas) inputUsernamePetugas.focus();
        return;
      }

      const payload = { id: idEdit > 0 ? idEdit : -1, nama, nip, divisi, wa, status, username };
      if (idEdit <= 0 && password) {
        payload.password = password;
      }

      fetch('/api/admin/petugas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(r => r.json())
        .then(data => {
          if (!data.success) {
            showToast(data.message || 'Gagal menyimpan data petugas.', 'danger');
            return;
          }
          if (Array.isArray(data.petugas)) dataPetugas = data.petugas;
          modalPetugas.classList.add('hidden');
          renderPetugasTable();
          showToast(data.message || `Data petugas "${nama}" berhasil disimpan!`);
          logActivity(idEdit > 0 ? `Memperbarui profil petugas: ${nama}` : `Menambahkan akun petugas baru: ${nama}`, 'Manajemen User');
        })
        .catch(() => {
          // Fallback: simpan lokal jika server tidak tersedia
          if (idEdit === -1) {
            const newId = dataPetugas.length ? Math.max(...dataPetugas.map(p => p.id)) + 1 : 1;
            dataPetugas.unshift({ id: newId, nama, username, nip, divisi, wa, status, lastLogin: 'Belum pernah login' });
            showToast(`Akun petugas "${nama}" berhasil ditambahkan (offline).`);
          } else {
            const p = dataPetugas.find(item => item.id === idEdit);
            if (p) { p.nama = nama; p.username = username; p.nip = nip; p.divisi = divisi; p.wa = wa; p.status = status; }
            showToast(`Data petugas "${nama}" berhasil diperbarui (offline).`);
          }
          modalPetugas.classList.add('hidden');
          renderPetugasTable();
          logActivity(idEdit > 0 ? `Memperbarui profil petugas: ${nama}` : `Menambahkan akun petugas baru: ${nama}`, 'Manajemen User');
        });
    });
  }

  // A2. MODAL RESET PASSWORD PETUGAS
  const modalResetPass = document.getElementById('modalResetPasswordPetugas');
  const formResetPass = document.getElementById('formResetPasswordPetugas');
  const resetNewPassword = document.getElementById('resetNewPassword');
  const toggleResetNewPass = document.getElementById('toggleResetNewPass');
  const btnUseDefaultResetPass = document.getElementById('btnUseDefaultResetPass');

  if (toggleResetNewPass && resetNewPassword) {
    toggleResetNewPass.addEventListener('click', () => {
      const isVisible = resetNewPassword.type === 'text';
      resetNewPassword.type = isVisible ? 'password' : 'text';
      const icon = document.getElementById('iconEyeResetModal');
      if (icon) {
        icon.innerHTML = isVisible
          ? '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle>'
          : '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>';
      }
    });
  }

  if (btnUseDefaultResetPass && resetNewPassword) {
    btnUseDefaultResetPass.addEventListener('click', () => {
      resetNewPassword.value = 'pdam1234';
      resetNewPassword.type = 'text';
      const icon = document.getElementById('iconEyeResetModal');
      if (icon) {
        icon.innerHTML = '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>';
      }
      showToast('Password default diisikan: pdam1234');
    });
  }

  if (formResetPass) {
    formResetPass.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('resetPetugasId').value;
      const targetName = document.getElementById('resetPetugasNama').textContent;
      const newPassword = resetNewPassword ? resetNewPassword.value.trim() : '';

      if (!newPassword || newPassword.length < 6) {
        showToast('Password baru minimal 6 karakter!', 'danger');
        if (resetNewPassword) resetNewPassword.focus();
        return;
      }

      const submitBtn = document.getElementById('btnSubmitResetPass');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Menyimpan...';
      }

      fetch(`/api/admin/petugas/${id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword })
      })
        .then(r => r.json())
        .then(data => {
          if (!data.success) {
            showToast(data.message || 'Gagal mereset password.', 'danger');
            return;
          }
          if (modalResetPass) modalResetPass.classList.add('hidden');
          showToast(data.message || 'Password berhasil direset!');
          logActivity(`Mereset password petugas ${targetName}`, 'Manajemen User');
        })
        .catch(() => {
          showToast('Terjadi kesalahan koneksi server.', 'danger');
        })
        .finally(() => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Simpan Password Baru';
          }
        });
    });
  }

  function attachPetugasActionEvents() {
    // Reset Password Petugas Modal
    document.querySelectorAll('.btn-reset-pass').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const nama = btn.getAttribute('data-nama');
        const username = btn.getAttribute('data-username');
        const modalReset = document.getElementById('modalResetPasswordPetugas');
        const resetId = document.getElementById('resetPetugasId');
        const resetNama = document.getElementById('resetPetugasNama');
        const resetUser = document.getElementById('resetPetugasUsername');
        const resetNewPass = document.getElementById('resetNewPassword');
        if (!modalReset) return;
        if (resetId) resetId.value = id;
        if (resetNama) resetNama.textContent = nama || '-';
        if (resetUser) resetUser.textContent = username ? `@${username}` : '-';
        if (resetNewPass) {
          resetNewPass.value = '';
          resetNewPass.type = 'password';
        }
        modalReset.classList.remove('hidden');
        if (resetNewPass) setTimeout(() => resetNewPass.focus(), 100);
      });
    });

    // Edit Profil Petugas
    document.querySelectorAll('.btn-edit-petugas').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.getAttribute('data-id'));
        const p = dataPetugas.find(item => item.id === id);
        if (p) {
          modalPetugasTitle.textContent = 'Edit Data Petugas';
          petugasIndexEdit.value = p.id;
          inputNamaPetugas.value = p.nama;
          inputNipPetugas.value = p.nip || '';
          inputDivisiPetugas.value = p.divisi || 'Petugas';
          inputWaPetugas.value = p.wa || '';
          inputStatusPetugas.value = p.status || 'Aktif';
          if (inputUsernamePetugas) inputUsernamePetugas.value = p.username || '';
          const wrapperPass = document.getElementById('wrapperPasswordPetugas');
          if (wrapperPass) wrapperPass.style.display = 'none';
          if (inputPasswordPetugas) { inputPasswordPetugas.value = ''; inputPasswordPetugas.required = false; }
          modalPetugas.classList.remove('hidden');
        }
      });
    });

    // Toggle Status (via API)
    document.querySelectorAll('.btn-toggle-status').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.getAttribute('data-id'));
        const p = dataPetugas.find(item => item.id === id);
        if (!p) return;
        fetch(`/api/admin/petugas/${id}/toggle-status`, { method: 'POST' })
          .then(r => r.json())
          .then(data => {
            if (data.success) {
              p.status = data.newStatus;
              showToast(data.message);
              logActivity(`Mengubah status akun ${p.nama} menjadi ${data.newStatus}`, 'Manajemen User');
              renderPetugasTable();
            } else {
              showToast(data.message || 'Gagal mengubah status.', 'danger');
            }
          })
          .catch(() => {
            p.status = p.status === 'Aktif' ? 'Nonaktif' : 'Aktif';
            showToast(`Status petugas "${p.nama}" diubah menjadi ${p.status} (offline).`);
            renderPetugasTable();
          });
      });
    });

    // Delete (via API)
    document.querySelectorAll('.btn-delete-petugas').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.getAttribute('data-id'));
        const p = dataPetugas.find(item => item.id === id);
        if (!p || !confirm(`Apakah Anda yakin ingin menghapus akun petugas "${p.nama}"?\n\nAksi ini tidak dapat dibatalkan.`)) return;
        fetch(`/api/admin/petugas/${id}`, { method: 'DELETE' })
          .then(r => r.json())
          .then(data => {
            if (data.success) {
              dataPetugas = dataPetugas.filter(item => item.id !== id);
              showToast(data.message || `Petugas "${p.nama}" dihapus.`, 'danger');
              logActivity(`Menghapus akun petugas: ${p.nama}`, 'Manajemen User');
              renderPetugasTable();
            } else {
              showToast(data.message || 'Gagal menghapus petugas.', 'danger');
            }
          })
          .catch(() => {
            dataPetugas = dataPetugas.filter(item => item.id !== id);
            showToast(`Petugas "${p.nama}" dihapus (offline).`, 'danger');
            renderPetugasTable();
          });
      });
    });
  }

  // B. MODAL DETAIL KUALITAS AIR
  const modalDetailKualitas = document.getElementById('modalDetailKualitas');
  const detailKualitasContent = document.getElementById('detailKualitasContent');

  function attachDetailModalEvents() {
    document.querySelectorAll('.btn-detail-kualitas').forEach(btn => {
      btn.addEventListener('click', () => {
        const sampleNo = btn.getAttribute('data-sample');
        const item = dataKualitas.find(s => s.no === sampleNo);
        if (!item || !detailKualitasContent) return;

        const isNormal = item.status === 'Memenuhi Baku Mutu';
        detailKualitasContent.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px;">
            <div>
              <span style="font-size:11px; font-weight:700; color:var(--cyan-accent); letter-spacing:1px;">KODE SAMPLE RESMI</span>
              <h4 style="font-size:18px; font-weight:800; color:#fff;">${item.no}</h4>
            </div>
            <span class="status-pill ${isNormal ? 'success' : 'warning'}">
              ${item.status}
            </span>
          </div>

          <div style="background:rgba(255,255,255,0.03); border:1px solid var(--border-color); border-radius:12px; padding:16px; margin-bottom:18px;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; font-size:13px;">
              <div><span style="color:var(--text-dim);">Waktu Pengambilan:</span><br><strong>${item.waktu}</strong></div>
              <div><span style="color:var(--text-dim);">Titik Lokasi:</span><br><strong>${item.lokasi}</strong></div>
              <div><span style="color:var(--text-dim);">Petugas Pemeriksa:</span><br><strong>${item.petugas}</strong></div>
              <div><span style="color:var(--text-dim);">Metode Uji:</span><br><strong>Spektrofotometri & Probe Digital</strong></div>
            </div>
          </div>

          <h5 style="font-size:13px; font-weight:700; color:var(--cyan-accent); margin-bottom:10px; text-transform:uppercase;">
            Hasil Parameter Laboratorium
          </h5>
          <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:10px; margin-bottom:18px;">
            <div style="background:var(--bg-input); padding:12px; border-radius:8px; text-align:center;">
              <span style="font-size:10px; color:var(--text-dim); display:block;">TURBIDITY</span>
              <strong style="font-size:16px; color:#fff;">${item.turbidity}</strong>
              <small style="display:block; font-size:10px; color:var(--text-muted);">&le; 3.0 NTU</small>
            </div>
            <div style="background:var(--bg-input); padding:12px; border-radius:8px; text-align:center;">
              <span style="font-size:10px; color:var(--text-dim); display:block;">TDS</span>
              <strong style="font-size:16px; color:#fff;">${item.tds}</strong>
              <small style="display:block; font-size:10px; color:var(--text-muted);">&le; 300 mg/L</small>
            </div>
            <div style="background:var(--bg-input); padding:12px; border-radius:8px; text-align:center;">
              <span style="font-size:10px; color:var(--text-dim); display:block;">PH</span>
              <strong style="font-size:16px; color:#fff;">${item.ph}</strong>
              <small style="display:block; font-size:10px; color:var(--text-muted);">6.5 - 8.5</small>
            </div>
            <div style="background:var(--bg-input); padding:12px; border-radius:8px; text-align:center;">
              <span style="font-size:10px; color:var(--text-dim); display:block;">TEMPERATUR</span>
              <strong style="font-size:16px; color:#fff;">${item.temp}</strong>
              <small style="display:block; font-size:10px; color:var(--text-muted);">°C Normal</small>
            </div>
          </div>

          <div style="margin-bottom:16px;">
            <span style="font-size:11px; font-weight:700; color:var(--text-dim); text-transform:uppercase; display:block; margin-bottom:6px;">Catatan Analis:</span>
            <p style="font-size:13px; color:var(--text-muted); line-height:1.5;">${item.catatan}</p>
          </div>

          <h5 style="font-size:13px; font-weight:700; color:var(--cyan-accent); margin-bottom:12px; text-transform:uppercase;">
            Dokumentasi 4 Foto Bukti Parameter Uji
          </h5>
          <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:12px; margin-bottom:18px;">
            <!-- Foto 1: Turbidity -->
            <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:center;">
              <span style="font-size:11px; font-weight:700; color:#00a8ff; display:block; margin-bottom:6px;">1. BUKTI TURBIDITY (${item.turbidity} NTU)</span>
              ${item.photos && item.photos.turbidity 
                ? `<img src="${item.photos.turbidity}" style="width:100%; height:115px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color); cursor:pointer;" onclick="window.open(this.src, '_blank')" title="Klik untuk lihat ukuran asli" alt="Bukti Turbidity">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(0,168,255,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00a8ff" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>Foto Turbidimeter Digital</div>`}
            </div>

            <!-- Foto 2: TDS -->
            <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:center;">
              <span style="font-size:11px; font-weight:700; color:#10b981; display:block; margin-bottom:6px;">2. BUKTI TDS (${item.tds} MG/L)</span>
              ${item.photos && item.photos.tds 
                ? `<img src="${item.photos.tds}" style="width:100%; height:115px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color); cursor:pointer;" onclick="window.open(this.src, '_blank')" title="Klik untuk lihat ukuran asli" alt="Bukti TDS">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(16,185,129,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>Foto TDS Meter Digital</div>`}
            </div>

            <!-- Foto 3: pH -->
            <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:center;">
              <span style="font-size:11px; font-weight:700; color:#f59e0b; display:block; margin-bottom:6px;">3. BUKTI PH AIR (${item.ph})</span>
              ${item.photos && item.photos.ph 
                ? `<img src="${item.photos.ph}" style="width:100%; height:115px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color); cursor:pointer;" onclick="window.open(this.src, '_blank')" title="Klik untuk lihat ukuran asli" alt="Bukti pH">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(245,158,11,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>Foto pH Meter / Indikator</div>`}
            </div>

            <!-- Foto 4: Temperatur -->
            <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:center;">
              <span style="font-size:11px; font-weight:700; color:#ef4444; display:block; margin-bottom:6px;">4. BUKTI TEMPERATUR (${item.temp} °C)</span>
              ${item.photos && item.photos.temp 
                ? `<img src="${item.photos.temp}" style="width:100%; height:115px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color); cursor:pointer;" onclick="window.open(this.src, '_blank')" title="Klik untuk lihat ukuran asli" alt="Bukti Temp">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(239,68,68,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>Foto Termometer Air</div>`}
            </div>
          </div>
        `;
        modalDetailKualitas.classList.remove('hidden');
      });
    });
  }

  function attachKualitasDeleteEvents() {
    document.querySelectorAll('.btn-delete-kualitas').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        const no = btn.getAttribute('data-sample');
        if (!confirm(`Apakah Anda yakin ingin menghapus data sampel "${no}" dari database?`)) return;

        fetch(`/api/kualitas-air/${id}`, { method: 'DELETE' })
          .then(r => r.json())
          .then(data => {
            if (data.success) {
              showToast(data.message || `Data sampel ${no} berhasil dihapus.`);
              logActivity(`Menghapus rekaman kualitas air: ${no}`, 'Input Data');
              loadKualitasFromServer(() => {
                renderOverviewTable();
                renderKualitasTable();
              });
            } else {
              showToast(data.message || 'Gagal menghapus sampel.', 'danger');
            }
          })
          .catch(() => showToast('Kesalahan koneksi saat menghapus.', 'danger'));
      });
    });
  }

  // C. MODAL INPUT UJI CEPAT & UPLOAD 4 FOTO PARAMETER
  const modalInputKualitas = document.getElementById('modalInputKualitas');
  const btnInputCepat = document.getElementById('btnInputCepat');
  const btnTambahSample = document.getElementById('btnTambahSample');
  const formInputKualitas = document.getElementById('formInputKualitas');

  // State upload foto parameter
  const adminUploadedPhotos = {
    turbidity: '',
    tds: '',
    ph: '',
    temp: ''
  };

  // Fungsi kompresi gambar sebelum upload agar ringan dan tidak melebihi payload
  function compressImage(file, maxWidth = 1280, maxHeight = 1280, quality = 0.75) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          if (width > maxWidth || height > maxHeight) {
            if (width / height > maxWidth / maxHeight) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const adminPhotoConfigs = [
    { key: 'turbidity', suffix: 'Turbidity' },
    { key: 'tds', suffix: 'Tds' },
    { key: 'ph', suffix: 'Ph' },
    { key: 'temp', suffix: 'Temp' }
  ];

  function resetAdminPhotoUploads() {
    adminPhotoConfigs.forEach(cfg => {
      adminUploadedPhotos[cfg.key] = '';
      const fileInput = document.getElementById(`fileAdminPhoto${cfg.suffix}`);
      const emptyState = document.getElementById(`emptyAdmin${cfg.suffix}`);
      const previewState = document.getElementById(`previewAdmin${cfg.suffix}`);
      const imgPreview = document.getElementById(`imgPreviewAdmin${cfg.suffix}`);
      const statusText = document.getElementById(`statusAdmin${cfg.suffix}Photo`);
      const photoCard = document.getElementById(`cardAdminPhoto${cfg.suffix}`);

      if (fileInput) fileInput.value = '';
      if (imgPreview) imgPreview.src = '';
      if (previewState) previewState.classList.add('hidden');
      if (emptyState) emptyState.classList.remove('hidden');
      if (statusText) {
        statusText.textContent = 'Belum Ada';
        statusText.className = 'photo-status';
      }
      if (photoCard) photoCard.classList.remove('has-photo');
    });
  }

  adminPhotoConfigs.forEach(cfg => {
    const fileInput = document.getElementById(`fileAdminPhoto${cfg.suffix}`);
    const emptyState = document.getElementById(`emptyAdmin${cfg.suffix}`);
    const previewState = document.getElementById(`previewAdmin${cfg.suffix}`);
    const imgPreview = document.getElementById(`imgPreviewAdmin${cfg.suffix}`);
    const statusText = document.getElementById(`statusAdmin${cfg.suffix}Photo`);
    const photoCard = document.getElementById(`cardAdminPhoto${cfg.suffix}`);

    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
          try {
            const compressed = await compressImage(file);
            adminUploadedPhotos[cfg.key] = compressed;
            if (imgPreview) imgPreview.src = compressed;
            if (emptyState) emptyState.classList.add('hidden');
            if (previewState) previewState.classList.remove('hidden');
            if (statusText) {
              statusText.textContent = '✓ Foto Siap';
              statusText.className = 'photo-status ready';
            }
            if (photoCard) photoCard.classList.add('has-photo');
          } catch (err) {
            showToast('Gagal memproses foto: ' + err.message, 'danger');
          }
        }
      });
    }
  });

  // Hapus/Ganti Foto Handler
  document.querySelectorAll('.btn-remove-admin-photo').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetParam = btn.getAttribute('data-target');
      const cfg = adminPhotoConfigs.find(c => c.suffix === targetParam);
      if (!cfg) return;

      adminUploadedPhotos[cfg.key] = '';
      const fileInput = document.getElementById(`fileAdminPhoto${cfg.suffix}`);
      const emptyState = document.getElementById(`emptyAdmin${cfg.suffix}`);
      const previewState = document.getElementById(`previewAdmin${cfg.suffix}`);
      const imgPreview = document.getElementById(`imgPreviewAdmin${cfg.suffix}`);
      const statusText = document.getElementById(`statusAdmin${cfg.suffix}Photo`);
      const photoCard = document.getElementById(`cardAdminPhoto${cfg.suffix}`);

      if (fileInput) fileInput.value = '';
      if (imgPreview) imgPreview.src = '';
      if (previewState) previewState.classList.add('hidden');
      if (emptyState) emptyState.classList.remove('hidden');
      if (statusText) {
        statusText.textContent = 'Belum Ada';
        statusText.className = 'photo-status';
      }
      if (photoCard) photoCard.classList.remove('has-photo');
    });
  });

  [btnInputCepat, btnTambahSample].forEach(btn => {
    if (btn) {
      btn.addEventListener('click', () => {
        if (formInputKualitas) formInputKualitas.reset();
        resetAdminPhotoUploads();
        modalInputKualitas.classList.remove('hidden');
      });
    }
  });

  if (formInputKualitas) {
    formInputKualitas.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formInputKualitas.querySelector('button[type="submit"]');
      const originalText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Menyimpan...'; }

      const lokasi = document.getElementById('inputTitikSample').value;
      const petugas = document.getElementById('inputPetugasUji').value;
      const turbidity = parseFloat(document.getElementById('inputTurbidity').value);
      const tds = parseFloat(document.getElementById('inputTds').value);
      const ph = parseFloat(document.getElementById('inputPh').value);
      const temp = parseFloat(document.getElementById('inputTemp').value);
      const catatan = document.getElementById('inputCatatanKualitas').value || 'Pemeriksaan rutin mandiri.';

      const now = new Date();
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const waktu = `${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}, ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
      const no_sample = `SMP-2026-${Math.floor(105 + Math.random() * 900)}`;

      try {
        const res = await fetch('/api/kualitas-air', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            no_sample, waktu, lokasi,
            turbidity, tds, ph, temp,
            catatan,
            foto_turbidity: adminUploadedPhotos.turbidity || '',
            foto_tds: adminUploadedPhotos.tds || '',
            foto_ph: adminUploadedPhotos.ph || '',
            foto_temp: adminUploadedPhotos.temp || ''
          })
        });

        let data = {};
        try {
          data = await res.json();
        } catch (_) {}

        if (!res.ok || !data.success) {
          const errMsg = data.message || (res.status === 413 ? 'Ukuran file foto terlalu besar. Silakan gunakan foto yang lebih kecil.' : (res.status === 401 ? 'Sesi login telah berakhir. Silakan login kembali.' : `Gagal menyimpan data uji (Status: ${res.status}).`));
          showToast(errMsg, 'danger');
          return;
        }

        showToast(`Data uji sampel ${no_sample} berhasil disimpan ke database!`);
        resetAdminPhotoUploads();
        modalInputKualitas.classList.add('hidden');
        // Reload data dari server
        loadKualitasFromServer(() => {
          renderOverviewTable();
          renderKualitasTable();
        });
        loadLogFromServer(() => renderLogTable());
      } catch (err) {
        showToast('Terjadi kesalahan koneksi server: ' + (err.message || 'Server tidak merespons'), 'danger');
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
      }
    });
  }

  // E. EXPORT EXCEL TABLE (.XLS) & CSV FEATURE
  function escapeXml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function generateExcelTableHtml(rows, periodeLabel, exporterTitle) {
    const printDate = new Date().toLocaleString('id-ID', {
      dateStyle: 'full',
      timeStyle: 'medium'
    });

    let countMemenuhi = 0;
    let countAnomali = 0;
    let sumTurb = 0, sumTds = 0, sumPh = 0, sumTemp = 0;
    let cntTurb = 0, cntTds = 0, cntPh = 0, cntTemp = 0;

    rows.forEach(r => {
      const isOk = (r.status || '').toLowerCase().includes('memenuhi');
      if (isOk) countMemenuhi++; else countAnomali++;

      const t = parseFloat(r.turbidity);
      if (!isNaN(t)) { sumTurb += t; cntTurb++; }

      const tds = parseFloat(r.tds);
      if (!isNaN(tds)) { sumTds += tds; cntTds++; }

      const p = parseFloat(r.ph);
      if (!isNaN(p)) { sumPh += p; cntPh++; }

      const tmp = parseFloat(r.temp);
      if (!isNaN(tmp)) { sumTemp += tmp; cntTemp++; }
    });

    const total = rows.length;
    const avgTurb = cntTurb ? (sumTurb / cntTurb).toFixed(2) : '-';
    const avgTds = cntTds ? (sumTds / cntTds).toFixed(1) : '-';
    const avgPh = cntPh ? (sumPh / cntPh).toFixed(2) : '-';
    const avgTemp = cntTemp ? (sumTemp / cntTemp).toFixed(1) : '-';
    const persenOk = total > 0 ? ((countMemenuhi / total) * 100).toFixed(1) : '0.0';
    const persenAnomali = total > 0 ? ((countAnomali / total) * 100).toFixed(1) : '0.0';

    let tableRows = '';
    rows.forEach((row, i) => {
      const isOk = (row.status || '').toLowerCase().includes('memenuhi');
      const statusBg = isOk ? '#DCFCE7' : '#FEE2E2';
      const statusTextCol = isOk ? '#15803D' : '#B91C1C';
      const statusLabel = isOk ? 'MEMENUHI SYARAT' : 'PERHATIAN / ANOMALI';
      const rowBg = i % 2 === 0 ? '#FFFFFF' : '#F8FAFC';

      tableRows += `
        <tr style="background-color:${rowBg};">
          <td style="border:0.5pt solid #000000; text-align:center; mso-number-format:'\\@';">${i + 1}</td>
          <td style="border:0.5pt solid #000000; text-align:center; font-weight:bold; color:#0369A1; mso-number-format:'\\@';">${escapeXml(row.no || '')}</td>
          <td style="border:0.5pt solid #000000; text-align:center; mso-number-format:'\\@';">${escapeXml(row.waktu || '')}</td>
          <td style="border:0.5pt solid #000000; text-align:left;">${escapeXml(row.lokasi || '')}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.00';">${escapeXml(String(row.turbidity ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.0';">${escapeXml(String(row.tds ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.00';">${escapeXml(String(row.ph ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.0';">${escapeXml(String(row.temp ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:left;">${escapeXml(row.petugas || '')}</td>
          <td style="border:0.5pt solid #000000; text-align:center; font-weight:bold; background-color:${statusBg}; color:${statusTextCol};">${statusLabel}</td>
        </tr>`;
    });

    return `
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:x="urn:schemas-microsoft-com:office:excel"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<!--[if gte mso 9]>
<xml>
 <x:ExcelWorkbook>
  <x:ExcelWorksheets>
   <x:ExcelWorksheet>
    <x:Name>Rekap Kualitas Air</x:Name>
    <x:WorksheetOptions>
     <x:DisplayGridlines/>
     <x:Print>
      <x:ValidPrinterInfo/>
      <x:Orientation>Landscape</x:Orientation>
     </x:Print>
    </x:WorksheetOptions>
   </x:ExcelWorksheet>
  </x:ExcelWorksheets>
 </x:ExcelWorkbook>
</xml>
<![endif]-->
<style>
  body, table { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11pt; }
  .kop-1 { font-size: 14pt; font-weight: bold; color: #0C4A6E; text-align: center; }
  .kop-2 { font-size: 12pt; font-weight: bold; color: #0284C7; text-align: center; }
  .kop-3 { font-size: 10pt; color: #334155; text-align: center; }
  .kop-ref { font-size: 9pt; color: #64748B; text-align: center; font-style: italic; }
  th { background-color: #0284C7; color: #FFFFFF; font-weight: bold; text-align: center; vertical-align: middle; border: 1pt solid #000000; padding: 8px 6px; }
  td { padding: 6px 8px; vertical-align: middle; }
</style>
</head>
<body>
  <table>
    <tr><td colspan="10" class="kop-1">PERUMDA AIR MINUM TIRTA KEUMEUNENG KOTA LANGSA</td></tr>
    <tr><td colspan="10" class="kop-2">REKAPITULASI HASIL MONITORING KUALITAS AIR BERSIH</td></tr>
    <tr><td colspan="10" class="kop-3">Periode: <strong>${escapeXml(periodeLabel || 'Semua Data')}</strong> | Pengunduh: ${escapeXml(exporterTitle || 'Administrator PDAM')} | Dicetak: ${escapeXml(printDate)}</td></tr>
    <tr><td colspan="10" class="kop-ref">Standar Rujukan: Permenkes RI No. 2 Tahun 2023 (Kekeruhan &le; 3 NTU, TDS &le; 300 mg/L, pH 6.5 - 8.5, Suhu Udara &plusmn; 3°C)</td></tr>
    <tr><td colspan="10"></td></tr>
    <thead>
      <tr style="height: 32px;">
        <th style="width: 45px;">NO</th>
        <th style="width: 140px;">KODE SAMPLE</th>
        <th style="width: 150px;">WAKTU UJI</th>
        <th style="width: 180px;">TITIK SAMPLING</th>
        <th style="width: 125px;">TURBIDITY (NTU)</th>
        <th style="width: 115px;">TDS (MG/L)</th>
        <th style="width: 85px;">PH</th>
        <th style="width: 115px;">TEMPERATUR (°C)</th>
        <th style="width: 160px;">PETUGAS PENGUJI</th>
        <th style="width: 170px;">STATUS MUTU</th>
      </tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
    <tfoot>
      <tr style="background-color: #E2E8F0; font-weight: bold;">
        <td colspan="4" style="border:1pt solid #000000; text-align:right; padding:8px;">RATA-RATA PENGUJIAN:</td>
        <td style="border:1pt solid #000000; text-align:right; mso-number-format:'0\\.00';">${avgTurb}</td>
        <td style="border:1pt solid #000000; text-align:right; mso-number-format:'0\\.0';">${avgTds}</td>
        <td style="border:1pt solid #000000; text-align:right; mso-number-format:'0\\.00';">${avgPh}</td>
        <td style="border:1pt solid #000000; text-align:right; mso-number-format:'0\\.0';">${avgTemp}</td>
        <td colspan="2" style="border:1pt solid #000000; text-align:center; font-size:10pt;">${total} Sampel Masuk</td>
      </tr>
      <tr style="background-color: #F8FAFC; font-weight: bold;">
        <td colspan="4" style="border:1pt solid #000000; text-align:right; padding:8px;">RINGKASAN STATUS KUALITAS:</td>
        <td colspan="3" style="border:1pt solid #000000; text-align:center; color:#15803D; background-color:#DCFCE7;">
          ✓ MEMENUHI BAKU MUTU: ${countMemenuhi} DATA (${persenOk}%)
        </td>
        <td colspan="3" style="border:1pt solid #000000; text-align:center; color:#B91C1C; background-color:#FEE2E2;">
          ⚠ ANOMALI / PERHATIAN: ${countAnomali} DATA (${persenAnomali}%)
        </td>
      </tr>
    </tfoot>
  </table>
</body>
</html>`.trim();
  }

  // ── Export dalam bentuk Tabel Excel (.xls)
  function exportDataKualitasToExcel(dataArr, filenameSuffix, periodeLabel) {
    const rows = dataArr || dataKualitas;
    const suffix = filenameSuffix || new Date().toISOString().slice(0, 10);
    if (!rows || rows.length === 0) {
      showToast('Tidak ada data untuk rentang waktu yang dipilih.', 'warning');
      return;
    }
    const htmlContent = generateExcelTableHtml(rows, periodeLabel || suffix, 'Administrator PDAM');
    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Rekap_Tabel_Kualitas_Air_PDAM_${suffix}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${rows.length} data berhasil diunduh dalam bentuk Tabel Excel (.xls)!`);
    logActivity(`Mengunduh rekap tabel Excel kualitas air (${suffix}, ${rows.length} data)`, 'Input Data');
  }

  // ── Export CSV Biasa (Alternatif)
  function exportDataKualitasToCSV(dataArr, filenameSuffix) {
    const rows = dataArr || dataKualitas;
    const suffix = filenameSuffix || new Date().toISOString().slice(0, 10);
    if (!rows || rows.length === 0) {
      showToast('Tidak ada data untuk rentang waktu yang dipilih.', 'warning');
      return;
    }
    let csvContent = 'data:text/csv;charset=utf-8,\uFEFF';
    csvContent += 'NO SAMPLE,WAKTU,LOKASI,TURBIDITY (NTU),TDS (MG/L),PH,TEMPERATUR (C),PETUGAS,STATUS MUTU\n';
    rows.forEach(row => {
      csvContent += `"${row.no}","${row.waktu}","${row.lokasi}","${row.turbidity}","${row.tds}","${row.ph}","${row.temp}","${row.petugas}","${row.status}"\n`;
    });
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Rekap_Kualitas_Air_PDAM_${suffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`${rows.length} data berhasil diunduh sebagai CSV.`);
    logActivity(`Mengunduh rekap CSV kualitas air (${suffix}, ${rows.length} data)`, 'Input Data');
  }

  // ── Export Dropdown Toggle
  const exportDropdownWrap = document.getElementById('exportDropdownWrap');
  const exportDropdownMenu = document.getElementById('exportDropdownMenu');
  const btnExportKualitas = document.getElementById('btnExportKualitas');
  const btnQuickExport = document.getElementById('btnQuickExport');

  if (btnExportKualitas && exportDropdownMenu) {
    btnExportKualitas.addEventListener('click', (e) => {
      e.stopPropagation();
      exportDropdownMenu.classList.toggle('active');
    });
    document.addEventListener('click', () => {
      if (exportDropdownMenu) exportDropdownMenu.classList.remove('active');
    });
  }

  // ── Helper export berdasarkan rentang preset
  function doExportByRentang(rentang) {
    const filtered = filterByDateRange(dataKualitas, rentang, null, null);
    const suffix = getRangeLabel(rentang);
    const labelMapping = {
      harian: 'Harian (Hari Ini)',
      mingguan: 'Mingguan (7 Hari Terakhir)',
      bulanan: 'Bulanan (Bulan Ini)',
      tahunan: 'Tahunan (Tahun Ini)'
    };
    const humanLabel = labelMapping[rentang] || rentang;
    exportDataKualitasToExcel(filtered, suffix, humanLabel);
    if (exportDropdownMenu) exportDropdownMenu.classList.remove('active');
  }

  const exportHarianBtn = document.getElementById('exportHarian');
  const exportMingguanBtn = document.getElementById('exportMingguan');
  const exportBulananBtn = document.getElementById('exportBulanan');
  const exportTahunanBtn = document.getElementById('exportTahunan');
  const exportSemuaBtn = document.getElementById('exportSemua');
  const exportCustomRangeBtn = document.getElementById('exportCustomRange');
  const modalExportCustom = document.getElementById('modalExportCustom');
  const exportDateFrom = document.getElementById('exportDateFrom');
  const exportDateTo = document.getElementById('exportDateTo');
  const exportCustomInfo = document.getElementById('exportCustomInfo');
  const exportCustomInfoText = document.getElementById('exportCustomInfoText');
  const btnDoExportCustom = document.getElementById('btnDoExportCustom');
  const btnDoExportCustomCSV = document.getElementById('btnDoExportCustomCSV');

  if (exportHarianBtn) exportHarianBtn.addEventListener('click', () => doExportByRentang('harian'));
  if (exportMingguanBtn) exportMingguanBtn.addEventListener('click', () => doExportByRentang('mingguan'));
  if (exportBulananBtn) exportBulananBtn.addEventListener('click', () => doExportByRentang('bulanan'));
  if (exportTahunanBtn) exportTahunanBtn.addEventListener('click', () => doExportByRentang('tahunan'));
  if (exportSemuaBtn) exportSemuaBtn.addEventListener('click', () => {
    exportDataKualitasToExcel(dataKualitas, `Lengkap_${new Date().toISOString().slice(0,10)}`, 'Semua Riwayat Data');
    if (exportDropdownMenu) exportDropdownMenu.classList.remove('active');
  });
  if (btnQuickExport) btnQuickExport.addEventListener('click', () => exportDataKualitasToExcel(dataKualitas, new Date().toISOString().slice(0,10), 'Cepat Hari Ini'));

  // ── Export Custom Range
  if (exportCustomRangeBtn && modalExportCustom) {
    exportCustomRangeBtn.addEventListener('click', () => {
      if (exportDropdownMenu) exportDropdownMenu.classList.remove('active');
      // Set default dates: bulan ini
      const now = new Date();
      if (exportDateFrom) exportDateFrom.value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-01`;
      if (exportDateTo) exportDateTo.value = now.toISOString().slice(0,10);
      updateCustomExportInfo();
      modalExportCustom.classList.remove('hidden');
    });
  }

  function updateCustomExportInfo() {
    if (!exportDateFrom || !exportDateTo || !exportCustomInfo || !exportCustomInfoText) return;
    const from = exportDateFrom.value ? new Date(exportDateFrom.value) : null;
    const to = exportDateTo.value ? new Date(exportDateTo.value + 'T23:59:59') : null;
    if (from && to) {
      const filtered = filterByDateRange(dataKualitas, null, from, to);
      exportCustomInfo.style.display = 'block';
      exportCustomInfoText.textContent = `${filtered.length} data ditemukan dalam rentang ${exportDateFrom.value} sampai ${exportDateTo.value}`;
    } else {
      exportCustomInfo.style.display = 'none';
    }
  }

  if (exportDateFrom) exportDateFrom.addEventListener('change', updateCustomExportInfo);
  if (exportDateTo) exportDateTo.addEventListener('change', updateCustomExportInfo);

  if (btnDoExportCustom) {
    btnDoExportCustom.addEventListener('click', () => {
      const from = exportDateFrom && exportDateFrom.value ? new Date(exportDateFrom.value) : null;
      const to = exportDateTo && exportDateTo.value ? new Date(exportDateTo.value + 'T23:59:59') : null;
      if (!from || !to) {
        showToast('Tentukan tanggal mulai dan akhir terlebih dahulu.', 'warning');
        return;
      }
      if (from > to) {
        showToast('Tanggal mulai tidak boleh lebih dari tanggal akhir.', 'warning');
        return;
      }
      const filtered = filterByDateRange(dataKualitas, null, from, to);
      const suffix = `Kustom_${exportDateFrom.value}_sd_${exportDateTo.value}`;
      exportDataKualitasToExcel(filtered, suffix, `Rentang: ${exportDateFrom.value} s/d ${exportDateTo.value}`);
      modalExportCustom.classList.add('hidden');
    });
  }

  if (btnDoExportCustomCSV) {
    btnDoExportCustomCSV.addEventListener('click', () => {
      const from = exportDateFrom && exportDateFrom.value ? new Date(exportDateFrom.value) : null;
      const to = exportDateTo && exportDateTo.value ? new Date(exportDateTo.value + 'T23:59:59') : null;
      if (!from || !to) {
        showToast('Tentukan tanggal mulai dan akhir terlebih dahulu.', 'warning');
        return;
      }
      if (from > to) {
        showToast('Tanggal mulai tidak boleh lebih dari tanggal akhir.', 'warning');
        return;
      }
      const filtered = filterByDateRange(dataKualitas, null, from, to);
      const suffix = `Kustom_${exportDateFrom.value}_sd_${exportDateTo.value}`;
      exportDataKualitasToCSV(filtered, suffix);
      modalExportCustom.classList.add('hidden');
    });
  }

  // F. PROFILE & PASSWORD FORMS (AKTIF BERFUNGSI KE BACKEND & DATABASE)
  const formEditProfile = document.getElementById('formEditProfile');
  if (formEditProfile) {
    formEditProfile.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formEditProfile.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';

      const nama = document.getElementById('adminFullName').value.trim();
      const username = document.getElementById('adminUsername').value.trim();
      const email = document.getElementById('adminEmail').value.trim();
      const phone = document.getElementById('adminPhone').value.trim();

      try {
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nama, username, email, phone })
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showToast(data.message || 'Gagal memperbarui profil.', 'danger');
          return;
        }

        currentUser = data.user;
        syncUserDataToUI(currentUser);
        showToast('Profil akun berhasil disimpan ke database!');
        logActivity(`Memperbarui profil administrator: ${nama} (@${username})`, 'Manajemen User');
      } catch (err) {
        showToast('Terjadi kesalahan koneksi server.', 'danger');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  const formChangePassword = document.getElementById('formChangePassword');
  if (formChangePassword) {
    formChangePassword.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formChangePassword.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;

      const currentPassword = document.getElementById('currentPassword').value;
      const newPassword = document.getElementById('newPassword').value;
      const confirmNewPassword = document.getElementById('confirmNewPassword').value;

      if (newPassword !== confirmNewPassword) {
        showToast('Konfirmasi kata sandi baru tidak cocok!', 'danger');
        return;
      }

      if (newPassword.length < 6) {
        showToast('Kata sandi baru minimal harus 6 karakter!', 'danger');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Memperbarui...';

      try {
        const res = await fetch('/api/change-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword })
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showToast(data.message || 'Gagal mengubah kata sandi.', 'danger');
          return;
        }

        showToast('Kata sandi akun Anda berhasil diperbarui di database!');
        logActivity('Mengubah kata sandi akun administrator utama', 'Autentikasi');
        formChangePassword.reset();
      } catch (err) {
        showToast('Terjadi kesalahan koneksi server saat memperbarui kata sandi.', 'danger');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  // G. FOTO PROFIL MANAGEMENT & PERSISTENCE
  const inputAvatarPhoto = document.getElementById('inputAvatarPhoto');
  const profileAvatarBigImg = document.getElementById('profileAvatarBigImg');
  const sidebarAvatarImg = document.getElementById('sidebarAvatarImg');
  const topbarAvatarImg = document.getElementById('topbarAvatarImg');
  const btnRemoveAvatar = document.getElementById('btnRemoveAvatar');
  const avatarInitials = document.querySelectorAll('.sidebar-user .avatar-initials, .topbar-user .avatar-initials, .profile-avatar-big .avatar-initials');

  function updateAllAvatars(dataUrl) {
    if (dataUrl) {
      if (profileAvatarBigImg) {
        profileAvatarBigImg.src = dataUrl;
        profileAvatarBigImg.classList.remove('hidden');
      }
      if (sidebarAvatarImg) {
        sidebarAvatarImg.src = dataUrl;
        sidebarAvatarImg.classList.remove('hidden');
      }
      if (topbarAvatarImg) {
        topbarAvatarImg.src = dataUrl;
        topbarAvatarImg.classList.remove('hidden');
      }
      avatarInitials.forEach(el => el.classList.add('hidden'));
      if (btnRemoveAvatar) btnRemoveAvatar.classList.remove('hidden');
    } else {
      if (profileAvatarBigImg) {
        profileAvatarBigImg.src = '';
        profileAvatarBigImg.classList.add('hidden');
      }
      if (sidebarAvatarImg) {
        sidebarAvatarImg.src = '';
        sidebarAvatarImg.classList.add('hidden');
      }
      if (topbarAvatarImg) {
        topbarAvatarImg.src = '';
        topbarAvatarImg.classList.add('hidden');
      }
      avatarInitials.forEach(el => el.classList.remove('hidden'));
      if (btnRemoveAvatar) btnRemoveAvatar.classList.add('hidden');
    }
  }

  // Muat foto profil tersimpan dari localStorage saat halaman dibuka
  try {
    const savedAvatar = localStorage.getItem('pdam_avatar_admin');
    if (savedAvatar) {
      updateAllAvatars(savedAvatar);
    }
  } catch (e) {}

  if (inputAvatarPhoto) {
    inputAvatarPhoto.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        showToast('File yang dipilih harus berupa gambar (JPG, PNG, WebP)!', 'danger');
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        showToast('Ukuran foto terlalu besar. Maksimal 5 MB!', 'danger');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target.result;
        try {
          localStorage.setItem('pdam_avatar_admin', dataUrl);
        } catch (err) {
          console.warn('Storage quota exceeded:', err);
        }
        updateAllAvatars(dataUrl);
        showToast('Foto profil berhasil diperbarui!');
        logActivity('Memperbarui foto profil administrator', 'Manajemen User');
      };
      reader.readAsDataURL(file);
    });
  }

  if (btnRemoveAvatar) {
    btnRemoveAvatar.addEventListener('click', () => {
      try {
        localStorage.removeItem('pdam_avatar_admin');
      } catch (e) {}
      if (inputAvatarPhoto) inputAvatarPhoto.value = '';
      updateAllAvatars(null);
      showToast('Foto profil dikembalikan ke inisial default.');
      logActivity('Menghapus foto profil kustom administrator', 'Manajemen User');
    });
  }

  // Klik user pill di topbar atau sidebar langsung menuju ke tab profil
  const topbarUserPill = document.getElementById('topbarUserPill');
  const sidebarUserFooter = document.getElementById('sidebarUserFooter');
  [topbarUserPill, sidebarUserFooter].forEach(pill => {
    if (pill) {
      pill.addEventListener('click', () => {
        switchSection('section-profil');
      });
    }
  });

  // H. LOG OUT MODAL & ACTION
  const btnSidebarLogout = document.getElementById('btnSidebarLogout');
  const modalLogout = document.getElementById('modalLogout');
  const confirmLogoutBtn = document.getElementById('confirmLogoutBtn');

  if (btnSidebarLogout && modalLogout) {
    btnSidebarLogout.addEventListener('click', () => {
      modalLogout.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    });
  }

  // Fungsi tutup modal logout
  function closeLogoutModal() {
    modalLogout.classList.add('hidden');
    document.body.style.overflow = '';
  }

  // Tombol Batal & × menutup modal
  if (modalLogout) {
    modalLogout.querySelectorAll('.modal-close-btn').forEach(btn => {
      btn.addEventListener('click', closeLogoutModal);
    });

    // Klik di luar modal (backdrop) juga menutup
    modalLogout.addEventListener('click', (e) => {
      if (e.target === modalLogout) closeLogoutModal();
    });
  }

  // Tombol ESC menutup modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalLogout && !modalLogout.classList.contains('hidden')) {
      closeLogoutModal();
    }
  });

  if (confirmLogoutBtn) {
    confirmLogoutBtn.addEventListener('click', async () => {
      confirmLogoutBtn.disabled = true;
      confirmLogoutBtn.textContent = 'Keluar...';
      showToast('Sesi Anda berakhir. Mengalihkan ke halaman login...');
      try {
        await fetch('/api/logout', { method: 'POST' });
      } catch (e) {}
      setTimeout(() => {
        window.location.href = '/login';
      }, 500);
    });
  }

  // H. BAKU MUTU EDIT NOTICE
  const btnSesuaikanBakuMutu = document.getElementById('btnSesuaikanBakuMutu');
  if (btnSesuaikanBakuMutu) {
    btnSesuaikanBakuMutu.addEventListener('click', () => {
      showToast('Pengaturan ambang batas baku mutu terkunci sesuai ketetapan Permenkes RI No. 2/2023.', 'warning');
    });
  }


  /* =========================================================
     9. INITIAL RENDERS — LOAD DATA DARI SERVER
     ========================================================= */
  // Load semua data dari database secara berurutan
  loadKualitasFromServer(() => {
    renderOverviewTable();
    renderKualitasTable();
  });
  loadPetugasFromServer();  // Sudah ada, load dari database
  loadLogFromServer(() => renderLogTable());

  // Log akses dashboard admin
  fetch('/api/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aksi: 'Membuka Dashboard Admin', kategori: 'Autentikasi' })
  }).catch(() => {});

});
