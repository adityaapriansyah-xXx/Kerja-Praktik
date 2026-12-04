/**
 * DASHBOARD PETUGAS LOGIC
 * Sistem Upload & Monitoring Kualitas Air Harian
 * Perumda Air Minum Kota Langsa (PDAM Tirta Keumeuneng)
 */

document.addEventListener('DOMContentLoaded', () => {

  /* =========================================================
     0. VALIDASI SESI PENGGUNA & ROLE USER
     ========================================================= */
  let currentPetugas = null;

  function syncPetugasDataToUI(user) {
    if (!user) return;
    const petugasFullName = document.getElementById('petugasFullName');
    const petugasUsername = document.getElementById('petugasUsername');
    const petugasWa = document.getElementById('petugasWa');
    const petugasEmail = document.getElementById('petugasEmail');

    if (petugasFullName) petugasFullName.value = user.nama || '';
    if (petugasUsername) petugasUsername.value = user.username || '';
    if (petugasWa) petugasWa.value = user.phone || '';
    if (petugasEmail) petugasEmail.value = user.email || '';

    const profileCardNamePetugas = document.getElementById('profileCardNamePetugas');
    const profileCardNipPetugas = document.getElementById('profileCardNipPetugas');
    const profileCardDivisiPetugas = document.getElementById('profileCardDivisiPetugas');
    const profileCardUsernamePetugas = document.getElementById('profileCardUsernamePetugas');

    if (profileCardNamePetugas) profileCardNamePetugas.textContent = user.nama || 'Ahmad Fauzi, S.Si.';
    if (profileCardNipPetugas && user.nip) profileCardNipPetugas.textContent = user.nip;
    if (profileCardDivisiPetugas && user.divisi) profileCardDivisiPetugas.textContent = user.divisi;
    if (profileCardUsernamePetugas) profileCardUsernamePetugas.textContent = user.username || 'petugas';

    const userDisplayEls = document.querySelectorAll('.user-name, .user-name-sm, .profile-name-big');
    userDisplayEls.forEach(el => {
      if (user.nama) el.textContent = user.nama;
    });

    const bannerHeading = document.querySelector('.banner-heading');
    if (bannerHeading && user.nama) {
      bannerHeading.textContent = `Selamat Datang, ${user.nama}`;
    }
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
      if (!data || !data.user || data.user.role !== 'user') {
        window.location.href = data?.user?.role === 'admin' ? '/admin/dashboard' : '/login';
        return;
      }
      currentPetugas = data.user;
      syncPetugasDataToUI(currentPetugas);
    })
    .catch(() => {
      window.location.href = '/login';
    });

  /* =========================================================
     1. INITIAL PETUGAS DATA STATE
     ========================================================= */

  // Laporan Kualitas Air — akan di-load dari server
  let riwayatPetugas = [];

  // Fungsi load riwayat kualitas air petugas dari server
  function loadRiwayatFromServer(callback) {
    fetch('/api/kualitas-air')
      .then(r => r.json())
      .then(data => {
        if (data.success && Array.isArray(data.data)) {
          riwayatPetugas = data.data;
          if (callback) callback();
          else {
            renderPetugasRecentTable();
            renderRiwayatTable();
          }
        }
      })
      .catch(() => {
        // Gunakan data seed lokal jika server error
        if (riwayatPetugas.length === 0) {
          riwayatPetugas = [
            { no: 'SMP-2026-104', waktu: '28 Okt 2026, 06:00 WIB', lokasi: 'WTP 3', turbidity: 1.25, tds: 138, ph: 7.20, temp: 27.4, status: 'Memenuhi Baku Mutu', catatan: 'Penyaringan pasir silika bekerja optimal.', photos: {} },
            { no: 'SMP-2026-100', waktu: '27 Okt 2026, 15:00 WIB', lokasi: 'WTP 1', turbidity: 24.8, tds: 190, ph: 6.90, temp: 28.0, status: 'Perhatian / Anomali', catatan: 'Air baku keruh akibat hujan tinggi di hulu.', photos: {} }
          ];
        }
        if (callback) callback();
        else { renderPetugasRecentTable(); renderRiwayatTable(); }
      });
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
    contentSections.forEach(sec => sec.classList.remove('active'));
    const targetSection = document.getElementById(targetSectionId);
    if (targetSection) targetSection.classList.add('active');

    navLinks.forEach(link => link.classList.remove('active'));
    if (linkEl) {
      linkEl.classList.add('active');
      currentSectionTitle.textContent = linkEl.querySelector('.nav-text').textContent;
    } else {
      const match = Array.from(navLinks).find(l => l.getAttribute('data-target') === targetSectionId);
      if (match) {
        match.classList.add('active');
        currentSectionTitle.textContent = match.querySelector('.nav-text').textContent;
      }
    }

    sidebar.classList.remove('mobile-open');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.getAttribute('data-target');
      switchSection(target, link);
    });
  });

  document.querySelectorAll('.nav-quick-jump').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-target');
      switchSection(target);
    });
  });

  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener('click', () => sidebar.classList.add('mobile-open'));
  }
  if (sidebarCloseBtn) {
    sidebarCloseBtn.addEventListener('click', () => sidebar.classList.remove('mobile-open'));
  }

  /* =========================================================
     3. LIVE CLOCK (WIB) & AUTO-FILL WAKTU
     ========================================================= */
  const clockDisplay = document.getElementById('clockDisplay');
  const waktuSamplingInput = document.getElementById('waktuSamplingInput');

  function getFormattedCurrentTime() {
    const now = new Date();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const d = now.getDate();
    const m = months[now.getMonth()];
    const y = now.getFullYear();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    return `${d} ${m} ${y}, ${hh}:${mm} WIB`;
  }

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

  if (waktuSamplingInput) {
    waktuSamplingInput.value = getFormattedCurrentTime();
  }

  /* =========================================================
     4. TOAST NOTIFICATIONS
     ========================================================= */
  const toastContainer = document.getElementById('toastContainer');
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <span>${message}</span>
      <button style="background:none; border:none; color:inherit; cursor:pointer; font-size:16px;">&times;</button>
    `;
    toast.querySelector('button').addEventListener('click', () => toast.remove());
    toastContainer.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, 4000);
  }

  /* =========================================================
     5. NOTIFICATION DROPDOWN TOGGLE
     ========================================================= */
  const notifBellBtn = document.getElementById('notifBellBtn');
  const notifDropdown = document.getElementById('notifDropdown');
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

  /* =========================================================
     6. UPLOAD FORM: PARAMETERS LIVE DIAGNOSTICS & DROPZONE
     ========================================================= */
  const inputParamTurbidity = document.getElementById('inputParamTurbidity');
  const inputParamTds = document.getElementById('inputParamTds');
  const inputParamPh = document.getElementById('inputParamPh');
  const inputParamTemp = document.getElementById('inputParamTemp');

  const badgeCheckTurbidity = document.getElementById('badgeCheckTurbidity');
  const badgeCheckTds = document.getElementById('badgeCheckTds');
  const badgeCheckPh = document.getElementById('badgeCheckPh');
  const badgeCheckTemp = document.getElementById('badgeCheckTemp');

  const liveStatusBadge = document.getElementById('liveStatusBadge');
  const liveStatusTitle = document.getElementById('liveStatusTitle');
  const liveStatusDesc = document.getElementById('liveStatusDesc');

  const summaryTurbidity = document.getElementById('summaryTurbidity');
  const summaryTds = document.getElementById('summaryTds');
  const summaryPh = document.getElementById('summaryPh');
  const summaryTemp = document.getElementById('summaryTemp');

  function evaluateParameters() {
    const turbidityVal = parseFloat(inputParamTurbidity.value);
    const tdsVal = parseFloat(inputParamTds.value);
    const phVal = parseFloat(inputParamPh.value);
    const tempVal = parseFloat(inputParamTemp.value);

    // Update summary values
    if (summaryTurbidity) summaryTurbidity.textContent = !isNaN(turbidityVal) ? `${turbidityVal} NTU` : '- NTU';
    if (summaryTds) summaryTds.textContent = !isNaN(tdsVal) ? `${tdsVal} mg/L` : '- mg/L';
    if (summaryPh) summaryPh.textContent = !isNaN(phVal) ? `${phVal}` : '-';
    if (summaryTemp) summaryTemp.textContent = !isNaN(tempVal) ? `${tempVal} °C` : '- °C';

    let isTurbidityOk = true;
    let isTdsOk = true;
    let isPhOk = true;
    let isTempOk = true;

    // Check Turbidity <= 3.0
    if (!isNaN(turbidityVal)) {
      if (turbidityVal <= 3.0) {
        badgeCheckTurbidity.className = 'status-pill success';
        badgeCheckTurbidity.textContent = '✓ Lulus (\le 3.0)';
      } else {
        isTurbidityOk = false;
        badgeCheckTurbidity.className = 'status-pill danger';
        badgeCheckTurbidity.textContent = '⚠ Melebihi (> 3.0)';
      }
    }

    // Check TDS <= 300
    if (!isNaN(tdsVal)) {
      if (tdsVal <= 300) {
        badgeCheckTds.className = 'status-pill success';
        badgeCheckTds.textContent = '✓ Lulus (\le 300)';
      } else {
        isTdsOk = false;
        badgeCheckTds.className = 'status-pill danger';
        badgeCheckTds.textContent = '⚠ Melebihi (> 300)';
      }
    }

    // Check pH 6.5 - 8.5
    if (!isNaN(phVal)) {
      if (phVal >= 6.5 && phVal <= 8.5) {
        badgeCheckPh.className = 'status-pill success';
        badgeCheckPh.textContent = '✓ Optimal (6.5-8.5)';
      } else {
        isPhOk = false;
        badgeCheckPh.className = 'status-pill warning';
        badgeCheckPh.textContent = phVal < 6.5 ? '⚠ Terlalu Asam' : '⚠ Terlalu Basa';
      }
    }

    // Check Temp
    if (!isNaN(tempVal)) {
      if (tempVal >= 24 && tempVal <= 31) {
        badgeCheckTemp.className = 'status-pill success';
        badgeCheckTemp.textContent = '✓ Normal';
      } else {
        isTempOk = false;
        badgeCheckTemp.className = 'status-pill warning';
        badgeCheckTemp.textContent = '⚠ Di luar Suhu Normal';
      }
    }

    // Overall Status Evaluation
    const allNormal = isTurbidityOk && isTdsOk && isPhOk && isTempOk;
    if (allNormal) {
      liveStatusBadge.className = 'status-pill success';
      liveStatusBadge.textContent = '✓ MEMENUHI BAKU MUTU';
      liveStatusTitle.textContent = 'Air Bersih Memenuhi Standar';
      liveStatusDesc.textContent = 'Seluruh nilai parameter yang dimasukkan berada dalam ambang batas toleransi Peraturan Menteri Kesehatan RI No. 2 Tahun 2023.';
    } else {
      liveStatusBadge.className = 'status-pill danger';
      liveStatusBadge.textContent = '⚠ PERHATIAN / ANOMALI AIR';
      liveStatusTitle.textContent = 'Terdapat Nilai Di Luar Ambang Batas';
      liveStatusDesc.textContent = 'Peringatan: Nilai parameter melebihi standar Permenkes. Periksa laju injeksi koagulan PAC atau koordinasikan segera dengan Operator IPA.';
    }
  }

  [inputParamTurbidity, inputParamTds, inputParamPh, inputParamTemp].forEach(inp => {
    if (inp) inp.addEventListener('input', evaluateParameters);
  });

  // 4 Photos Upload State
  const uploadedPhotos = {
    turbidity: '',
    tds: '',
    ph: '',
    temp: ''
  };

  // Fungsi kompresi gambar sebelum upload agar ringan dan tidak melebihi batas payload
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

  const photoConfigs = [
    { key: 'turbidity', suffix: 'Turbidity' },
    { key: 'tds', suffix: 'Tds' },
    { key: 'ph', suffix: 'Ph' },
    { key: 'temp', suffix: 'Temp' }
  ];

  photoConfigs.forEach(cfg => {
    const fileInput = document.getElementById(`filePhoto${cfg.suffix}`);
    const emptyState = document.getElementById(`empty${cfg.suffix}`);
    const previewState = document.getElementById(`preview${cfg.suffix}`);
    const imgPreview = document.getElementById(`imgPreview${cfg.suffix}`);
    const statusText = document.getElementById(`status${cfg.suffix}Photo`);
    const photoCard = document.getElementById(`cardPhoto${cfg.suffix}`);

    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) {
          try {
            const compressed = await compressImage(file);
            uploadedPhotos[cfg.key] = compressed;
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

  // Handle Remove Photo Buttons
  document.querySelectorAll('.btn-remove-param-photo').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetParam = btn.getAttribute('data-target');
      const cfg = photoConfigs.find(c => c.suffix === targetParam);
      if (!cfg) return;

      uploadedPhotos[cfg.key] = '';
      const fileInput = document.getElementById(`filePhoto${cfg.suffix}`);
      const emptyState = document.getElementById(`empty${cfg.suffix}`);
      const previewState = document.getElementById(`preview${cfg.suffix}`);
      const statusText = document.getElementById(`status${cfg.suffix}Photo`);
      const photoCard = document.getElementById(`cardPhoto${cfg.suffix}`);

      if (fileInput) fileInput.value = '';
      if (previewState) previewState.classList.add('hidden');
      if (emptyState) emptyState.classList.remove('hidden');
      if (statusText) {
        statusText.textContent = 'Belum Ada';
        statusText.className = 'photo-status';
      }
      if (photoCard) photoCard.classList.remove('has-photo');
    });
  });

  // Form Upload Kualitas Submission
  const formUploadKualitas = document.getElementById('formUploadKualitas');
  if (formUploadKualitas) {
    formUploadKualitas.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formUploadKualitas.querySelector('button[type="submit"]');
      const originalText = submitBtn ? submitBtn.textContent : '';
      if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Mengirim...'; }

      const lokasi = document.getElementById('titikSamplingSelect').value;
      const turbidity = parseFloat(inputParamTurbidity.value);
      const tds = parseFloat(inputParamTds.value);
      const ph = parseFloat(inputParamPh.value);
      const temp = parseFloat(inputParamTemp.value);
      const catatan = document.getElementById('catatanPemeriksaan').value || 'Pemeriksaan rutin laboratorium shift pagi.';

      if (!lokasi) {
        showToast('Silakan pilih titik pengambilan sampel.', 'warning');
        if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
        return;
      }

      const newSampleNo = `SMP-2026-${Math.floor(105 + Math.random() * 900)}`;
      const waktuLapor = getFormattedCurrentTime();

      const payload = {
        no_sample: newSampleNo,
        waktu: waktuLapor,
        lokasi, turbidity, tds, ph, temp, catatan,
        foto_turbidity: uploadedPhotos.turbidity || '',
        foto_tds: uploadedPhotos.tds || '',
        foto_ph: uploadedPhotos.ph || '',
        foto_temp: uploadedPhotos.temp || ''
      };

      try {
        const res = await fetch('/api/kualitas-air', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        let data = {};
        try {
          data = await res.json();
        } catch (_) {}

        if (!res.ok || !data.success) {
          const errMsg = data.message || (res.status === 413 ? 'Ukuran file foto terlalu besar.' : (res.status === 401 ? 'Sesi login telah berakhir. Silakan login kembali.' : `Gagal menyimpan data uji (Status: ${res.status}).`));
          showToast(errMsg, 'danger');
          return;
        }

        showToast(`Laporan pengujian ${newSampleNo} beserta foto bukti berhasil disimpan ke database!`);
      } catch (err) {
        // Fallback: simpan lokal
        const isNormal = turbidity <= 3.0 && tds <= 300 && (ph >= 6.5 && ph <= 8.5);
        riwayatPetugas.unshift({
          no: newSampleNo, waktu: waktuLapor, lokasi, turbidity, tds, ph, temp,
          status: isNormal ? 'Memenuhi Baku Mutu' : 'Perhatian / Anomali',
          catatan,
          photos: { turbidity: uploadedPhotos.turbidity, tds: uploadedPhotos.tds, ph: uploadedPhotos.ph, temp: uploadedPhotos.temp }
        });
        showToast(`Laporan ${newSampleNo} disimpan lokal (server tidak tersedia).`);
      }

      // Reset form & state
      formUploadKualitas.reset();
      photoConfigs.forEach(cfg => {
        uploadedPhotos[cfg.key] = '';
        const fileInput = document.getElementById(`filePhoto${cfg.suffix}`);
        const emptyState = document.getElementById(`empty${cfg.suffix}`);
        const previewState = document.getElementById(`preview${cfg.suffix}`);
        const statusText = document.getElementById(`status${cfg.suffix}Photo`);
        const photoCard = document.getElementById(`cardPhoto${cfg.suffix}`);

        if (fileInput) fileInput.value = '';
        if (previewState) previewState.classList.add('hidden');
        if (emptyState) emptyState.classList.remove('hidden');
        if (statusText) { statusText.textContent = 'Belum Ada'; statusText.className = 'photo-status'; }
        if (photoCard) photoCard.classList.remove('has-photo');
      });

      waktuSamplingInput.value = getFormattedCurrentTime();
      evaluateParameters();

      // Reload data dari server
      loadRiwayatFromServer(() => {
        renderPetugasRecentTable();
        renderRiwayatTable();
      });

      // Switch to Riwayat after brief delay
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalText; }
      setTimeout(() => { switchSection('section-riwayat'); }, 800);
    });
  }

  /* =========================================================
     6.5. SVG PARAMETER TREND CHART LOGIC (BERANDA)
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

    const areaD = `${pathD} L ${coords[coords.length - 1].x} 200 L ${coords[0].x} 200 Z`;
    chartArea.setAttribute('d', areaD);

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

  // Quick Export CSV in Beranda
  const btnQuickExport = document.getElementById('btnQuickExport');
  if (btnQuickExport) {
    btnQuickExport.addEventListener('click', () => {
      let csvContent = 'data:text/csv;charset=utf-8,';
      csvContent += 'NO SAMPLE,WAKTU,LOKASI,TURBIDITY (NTU),TDS (MG/L),PH,TEMPERATUR (C),PETUGAS,STATUS MUTU\n';
      riwayatPetugas.forEach(row => {
        const namaP = row.petugas || (currentPetugas && currentPetugas.nama ? currentPetugas.nama : 'Ahmad Fauzi (Lab)');
        csvContent += `"${row.no}","${row.waktu}","${row.lokasi}","${row.turbidity}","${row.tds}","${row.ph}","${row.temp}","${namaP}","${row.status}"\n`;
      });
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `Rekap_Kualitas_Air_Petugas_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Rekap riwayat kualitas air harian berhasil diunduh (CSV).');
    });
  }

  /* =========================================================
     7. RENDER TABLES: OVERVIEW RECENT & RIWAYAT LAPORAN
     ========================================================= */

  // A. Render Recent Table in Beranda (Persis sama dengan Beranda Admin)
  const petugasRecentTableBody = document.getElementById('petugasRecentTableBody');
  function renderPetugasRecentTable() {
    if (!petugasRecentTableBody) return;
    petugasRecentTableBody.innerHTML = '';
    riwayatPetugas.slice(0, 4).forEach(item => {
      const tr = document.createElement('tr');
      const isNormal = item.status === 'Memenuhi Baku Mutu';
      const namaPetugas = item.petugas || (currentPetugas && currentPetugas.nama ? currentPetugas.nama : 'Ahmad Fauzi (Lab)');
      tr.innerHTML = `
        <td><strong class="text-white">${item.waktu}</strong></td>
        <td>${item.lokasi}</td>
        <td><span class="badge ${item.turbidity <= 3.0 ? 'badge-count' : 'badge-warning'}">${item.turbidity} NTU</span></td>
        <td>${item.tds} mg/L</td>
        <td>${item.ph}</td>
        <td>${item.temp} °C</td>
        <td>${namaPetugas}</td>
        <td>
          <span class="status-pill ${isNormal ? 'success' : 'warning'}">
            ${isNormal ? '✓ Memenuhi Baku' : '⚠ Anomali Air'}
          </span>
        </td>
        <td>
          <button type="button" class="btn btn-sm btn-outline btn-detail-sample" data-sample="${item.no}">
            Detail
          </button>
        </td>
      `;
      petugasRecentTableBody.appendChild(tr);
    });
    attachSampleDetailEvents();
  }

  // B. Render Riwayat Laporan Table
  const riwayatTableBody = document.getElementById('riwayatTableBody');
  const searchRiwayatInput = document.getElementById('searchRiwayatInput');
  const filterRiwayatLokasi = document.getElementById('filterRiwayatLokasi');
  const filterRiwayatStatus = document.getElementById('filterRiwayatStatus');
  const filterRentangWaktuPetugas = document.getElementById('filterRentangWaktuPetugas');
  const badgeRiwayatCount = document.getElementById('badgeRiwayatCount');

  // ── Parsing waktu format "28 Okt 2026, 06:00 WIB"
  const BULAN_MAP_P = { Jan:0, Feb:1, Mar:2, Apr:3, Mei:4, Jun:5, Jul:6, Agu:7, Sep:8, Okt:9, Nov:10, Des:11 };
  function parseWaktuStrP(waktuStr) {
    try {
      const match = waktuStr.match(/(\d+)\s+(\w+)\s+(\d{4})/);
      if (!match) return null;
      const d = parseInt(match[1]);
      const m = BULAN_MAP_P[match[2]];
      const y = parseInt(match[3]);
      if (m === undefined) return null;
      return new Date(y, m, d);
    } catch { return null; }
  }

  // ── Mendapatkan batas tanggal berdasarkan rentang
  function getDateRangeP(rentang) {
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
  function filterByDateRangeP(data, rentang, fromDate, toDate) {
    if (rentang === 'all' && !fromDate && !toDate) return data;
    let range = null;
    if (rentang && rentang !== 'all') range = getDateRangeP(rentang);
    else if (fromDate && toDate) range = { from: fromDate, to: toDate };
    if (!range) return data;
    return data.filter(item => {
      const d = parseWaktuStrP(item.waktu);
      if (!d) return true;
      return d >= range.from && d <= range.to;
    });
  }

  // ── Label untuk nama file CSV
  function getRangeLabelP(rentang) {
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

  function renderRiwayatTable() {

    if (!riwayatTableBody) return;
    const query = searchRiwayatInput ? searchRiwayatInput.value.toLowerCase() : '';
    const lokasiFilter = filterRiwayatLokasi ? filterRiwayatLokasi.value : 'all';
    const statusFilter = filterRiwayatStatus ? filterRiwayatStatus.value : 'all';

    riwayatTableBody.innerHTML = '';
    let filtered = riwayatPetugas.filter(item => {
      const cleanQuery = query.replace(/\s+/g, '');
      const matchQuery = item.no.toLowerCase().includes(query) ||
                         item.lokasi.toLowerCase().includes(query) ||
                         item.lokasi.toLowerCase().replace(/\s+/g, '').includes(cleanQuery) ||
                         item.waktu.toLowerCase().includes(query);
      const matchLokasi = (lokasiFilter === 'all') || 
                          item.lokasi.includes(lokasiFilter) ||
                          item.lokasi.toLowerCase().replace(/\s+/g, '') === lokasiFilter.toLowerCase().replace(/\s+/g, '');
      const matchStatus = (statusFilter === 'all') || item.status === statusFilter;
      return matchQuery && matchLokasi && matchStatus;
    });

    // Filter berdasarkan rentang waktu
    const rentangFilter = filterRentangWaktuPetugas ? filterRentangWaktuPetugas.value : 'all';
    filtered = filterByDateRangeP(filtered, rentangFilter, null, null);

    if (badgeRiwayatCount) {
      badgeRiwayatCount.textContent = riwayatPetugas.length;
    }

    if (filtered.length === 0) {
      riwayatTableBody.innerHTML = `<tr><td colspan="10" style="text-align:center; padding:30px; color:var(--text-muted);">Tidak ada rekaman pengujian yang cocok.</td></tr>`;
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
        <td>
          <span style="display:inline-flex; align-items:center; gap:4px; color:var(--cyan-accent); font-size:12px; cursor:pointer;" class="btn-detail-sample" data-sample="${item.no}">
            📷 Foto Uji
          </span>
        </td>
        <td>
          <span class="status-pill ${isNormal ? 'success' : 'warning'}">
            ${isNormal ? '✓ Memenuhi' : '⚠ Anomali'}
          </span>
        </td>
        <td>
          <button type="button" class="btn btn-sm btn-outline btn-detail-sample" data-sample="${item.no}">
            Lihat
          </button>
        </td>
      `;
      riwayatTableBody.appendChild(tr);
    });

    attachSampleDetailEvents();
  }

  if (searchRiwayatInput) searchRiwayatInput.addEventListener('input', renderRiwayatTable);
  if (filterRiwayatLokasi) filterRiwayatLokasi.addEventListener('change', renderRiwayatTable);
  if (filterRiwayatStatus) filterRiwayatStatus.addEventListener('change', renderRiwayatTable);
  if (filterRentangWaktuPetugas) filterRentangWaktuPetugas.addEventListener('change', renderRiwayatTable);

  /* =========================================================
     7B. EXPORT EXCEL TABLE (.XLS) & CSV PETUGAS
     ========================================================= */
  function escapeXmlP(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function generatePetugasExcelTableHtml(rows, periodeLabel) {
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
          <td style="border:0.5pt solid #000000; text-align:center; font-weight:bold; color:#0369A1; mso-number-format:'\\@';">${escapeXmlP(row.no || '')}</td>
          <td style="border:0.5pt solid #000000; text-align:center; mso-number-format:'\\@';">${escapeXmlP(row.waktu || '')}</td>
          <td style="border:0.5pt solid #000000; text-align:left;">${escapeXmlP(row.lokasi || '')}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.00';">${escapeXmlP(String(row.turbidity ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.0';">${escapeXmlP(String(row.tds ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.00';">${escapeXmlP(String(row.ph ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:right; mso-number-format:'0\\.0';">${escapeXmlP(String(row.temp ?? ''))}</td>
          <td style="border:0.5pt solid #000000; text-align:left;">${escapeXmlP(row.petugas || '')}</td>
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
    <x:Name>Laporan Pengujian Petugas</x:Name>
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
    <tr><td colspan="10" class="kop-2">LAPORAN REKAPITULASI PENGUJIAN SAMPEL AIR - PETUGAS</td></tr>
    <tr><td colspan="10" class="kop-3">Periode: <strong>${escapeXmlP(periodeLabel || 'Semua Data')}</strong> | Dicetak: ${escapeXmlP(printDate)}</td></tr>
    <tr><td colspan="10" class="kop-ref">Standar Rujukan: Permenkes RI No. 2 Tahun 2023 (Kekeruhan &le; 3 NTU, TDS &le; 300 mg/L, pH 6.5 - 8.5)</td></tr>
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
        <td colspan="2" style="border:1pt solid #000000; text-align:center; font-size:10pt;">${total} Sampel</td>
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

  function exportPetugasToExcel(dataArr, filenameSuffix, periodeLabel) {
    const rows = dataArr || riwayatPetugas;
    const suffix = filenameSuffix || new Date().toISOString().slice(0, 10);
    if (!rows || rows.length === 0) {
      showToast('Tidak ada data untuk rentang waktu yang dipilih.', 'warning');
      return;
    }
    const htmlContent = generatePetugasExcelTableHtml(rows, periodeLabel || suffix);
    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Laporan_Tabel_Pengujian_PDAM_${suffix}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${rows.length} laporan berhasil diunduh dalam bentuk Tabel Excel (.xls)!`);
  }

  function exportPetugasToCSV(dataArr, filenameSuffix) {
    const rows = dataArr || riwayatPetugas;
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
    link.setAttribute('download', `Laporan_Pengujian_PDAM_${suffix}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`${rows.length} data berhasil diunduh sebagai CSV.`);
  }

  // ── Dropdown Toggle Petugas
  const petugasExportDropdownWrap = document.getElementById('petugasExportDropdownWrap');
  const petugasExportDropdownMenu = document.getElementById('petugasExportDropdownMenu');
  const btnExportPetugasCSV = document.getElementById('btnExportPetugasCSV');

  if (btnExportPetugasCSV && petugasExportDropdownMenu) {
    btnExportPetugasCSV.addEventListener('click', (e) => {
      e.stopPropagation();
      petugasExportDropdownMenu.classList.toggle('active');
    });
    document.addEventListener('click', () => {
      if (petugasExportDropdownMenu) petugasExportDropdownMenu.classList.remove('active');
    });
  }

  function doExportPetugasByRentang(rentang) {
    const filtered = filterByDateRangeP(riwayatPetugas, rentang, null, null);
    const suffix = getRangeLabelP(rentang);
    const labelMapping = {
      harian: 'Harian (Hari Ini)',
      mingguan: 'Mingguan (7 Hari Terakhir)',
      bulanan: 'Bulanan (Bulan Ini)',
      tahunan: 'Tahunan (Tahun Ini)'
    };
    exportPetugasToExcel(filtered, suffix, labelMapping[rentang] || rentang);
    if (petugasExportDropdownMenu) petugasExportDropdownMenu.classList.remove('active');
  }

  const petugasExportHarian = document.getElementById('petugasExportHarian');
  const petugasExportMingguan = document.getElementById('petugasExportMingguan');
  const petugasExportBulanan = document.getElementById('petugasExportBulanan');
  const petugasExportTahunan = document.getElementById('petugasExportTahunan');
  const petugasExportSemua = document.getElementById('petugasExportSemua');
  const petugasExportCustom = document.getElementById('petugasExportCustom');
  const modalPetugasExportCustom = document.getElementById('modalPetugasExportCustom');
  const petugasExportDateFrom = document.getElementById('petugasExportDateFrom');
  const petugasExportDateTo = document.getElementById('petugasExportDateTo');
  const petugasExportCustomInfo = document.getElementById('petugasExportCustomInfo');
  const petugasExportCustomInfoText = document.getElementById('petugasExportCustomInfoText');
  const btnDoPetugasExportCustom = document.getElementById('btnDoPetugasExportCustom');
  const btnDoPetugasExportCustomCSV = document.getElementById('btnDoPetugasExportCustomCSV');

  if (petugasExportHarian) petugasExportHarian.addEventListener('click', () => doExportPetugasByRentang('harian'));
  if (petugasExportMingguan) petugasExportMingguan.addEventListener('click', () => doExportPetugasByRentang('mingguan'));
  if (petugasExportBulanan) petugasExportBulanan.addEventListener('click', () => doExportPetugasByRentang('bulanan'));
  if (petugasExportTahunan) petugasExportTahunan.addEventListener('click', () => doExportPetugasByRentang('tahunan'));
  if (petugasExportSemua) petugasExportSemua.addEventListener('click', () => {
    exportPetugasToExcel(riwayatPetugas, `Lengkap_${new Date().toISOString().slice(0,10)}`, 'Semua Laporan Saya');
    if (petugasExportDropdownMenu) petugasExportDropdownMenu.classList.remove('active');
  });

  if (petugasExportCustom && modalPetugasExportCustom) {
    petugasExportCustom.addEventListener('click', () => {
      if (petugasExportDropdownMenu) petugasExportDropdownMenu.classList.remove('active');
      const now = new Date();
      if (petugasExportDateFrom) petugasExportDateFrom.value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-01`;
      if (petugasExportDateTo) petugasExportDateTo.value = now.toISOString().slice(0,10);
      updatePetugasCustomExportInfo();
      modalPetugasExportCustom.classList.remove('hidden');
    });
  }

  function updatePetugasCustomExportInfo() {
    if (!petugasExportDateFrom || !petugasExportDateTo || !petugasExportCustomInfo || !petugasExportCustomInfoText) return;
    const from = petugasExportDateFrom.value ? new Date(petugasExportDateFrom.value) : null;
    const to = petugasExportDateTo.value ? new Date(petugasExportDateTo.value + 'T23:59:59') : null;
    if (from && to) {
      const filtered = filterByDateRangeP(riwayatPetugas, null, from, to);
      petugasExportCustomInfo.style.display = 'block';
      petugasExportCustomInfoText.textContent = `${filtered.length} data ditemukan dalam rentang ${petugasExportDateFrom.value} sampai ${petugasExportDateTo.value}`;
    } else {
      petugasExportCustomInfo.style.display = 'none';
    }
  }

  if (petugasExportDateFrom) petugasExportDateFrom.addEventListener('change', updatePetugasCustomExportInfo);
  if (petugasExportDateTo) petugasExportDateTo.addEventListener('change', updatePetugasCustomExportInfo);

  if (btnDoPetugasExportCustom) {
    btnDoPetugasExportCustom.addEventListener('click', () => {
      const from = petugasExportDateFrom && petugasExportDateFrom.value ? new Date(petugasExportDateFrom.value) : null;
      const to = petugasExportDateTo && petugasExportDateTo.value ? new Date(petugasExportDateTo.value + 'T23:59:59') : null;
      if (!from || !to) {
        showToast('Tentukan tanggal mulai dan akhir terlebih dahulu.', 'warning');
        return;
      }
      if (from > to) {
        showToast('Tanggal mulai tidak boleh lebih dari tanggal akhir.', 'warning');
        return;
      }
      const filtered = filterByDateRangeP(riwayatPetugas, null, from, to);
      const suffix = `Kustom_${petugasExportDateFrom.value}_sd_${petugasExportDateTo.value}`;
      exportPetugasToExcel(filtered, suffix, `Rentang: ${petugasExportDateFrom.value} s/d ${petugasExportDateTo.value}`);
      modalPetugasExportCustom.classList.add('hidden');
    });
  }

  if (btnDoPetugasExportCustomCSV) {
    btnDoPetugasExportCustomCSV.addEventListener('click', () => {
      const from = petugasExportDateFrom && petugasExportDateFrom.value ? new Date(petugasExportDateFrom.value) : null;
      const to = petugasExportDateTo && petugasExportDateTo.value ? new Date(petugasExportDateTo.value + 'T23:59:59') : null;
      if (!from || !to) {
        showToast('Tentukan tanggal mulai dan akhir terlebih dahulu.', 'warning');
        return;
      }
      if (from > to) {
        showToast('Tanggal mulai tidak boleh lebih dari tanggal akhir.', 'warning');
        return;
      }
      const filtered = filterByDateRangeP(riwayatPetugas, null, from, to);
      const suffix = `Kustom_${petugasExportDateFrom.value}_sd_${petugasExportDateTo.value}`;
      exportPetugasToCSV(filtered, suffix);
      modalPetugasExportCustom.classList.add('hidden');
    });
  }

  // Tutup modal custom jika klik close
  if (modalPetugasExportCustom) {
    modalPetugasExportCustom.querySelectorAll('.modal-close-btn').forEach(btn => {
      btn.addEventListener('click', () => modalPetugasExportCustom.classList.add('hidden'));
    });
    modalPetugasExportCustom.addEventListener('click', (e) => {
      if (e.target === modalPetugasExportCustom) modalPetugasExportCustom.classList.add('hidden');
    });
  }

  /* =========================================================
     8. MODAL DETAIL FOTO BUKTI
     ========================================================= */
  const modalDetailFoto = document.getElementById('modalDetailFoto');
  const detailFotoContent = document.getElementById('detailFotoContent');

  function attachSampleDetailEvents() {
    document.querySelectorAll('.btn-detail-sample').forEach(btn => {
      btn.addEventListener('click', () => {
        const sampleNo = btn.getAttribute('data-sample');
        const item = riwayatPetugas.find(s => s.no === sampleNo);
        if (!item || !detailFotoContent) return;

        const isNormal = item.status === 'Memenuhi Baku Mutu';
        detailFotoContent.innerHTML = `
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
              <div><span style="color:var(--text-dim);">Titik Sampling:</span><br><strong>${item.lokasi}</strong></div>
              <div><span style="color:var(--text-dim);">Petugas Penguji:</span><br><strong>Ahmad Fauzi, S.Si. (Lab)</strong></div>
              <div><span style="color:var(--text-dim);">Standar Rujukan:</span><br><strong>Permenkes No. 2/2023</strong></div>
            </div>
          </div>

          <h5 style="font-size:13px; font-weight:700; color:var(--cyan-accent); margin-bottom:10px; text-transform:uppercase;">
            Parameter Terukur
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
                ? `<img src="${item.photos.turbidity}" style="width:100%; height:110px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color);" alt="Bukti Turbidity">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(0,168,255,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00a8ff" stroke-width="2"><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>Foto Turbidimeter Digital</div>`}
            </div>

            <!-- Foto 2: TDS -->
            <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:center;">
              <span style="font-size:11px; font-weight:700; color:#10b981; display:block; margin-bottom:6px;">2. BUKTI TDS (${item.tds} MG/L)</span>
              ${item.photos && item.photos.tds 
                ? `<img src="${item.photos.tds}" style="width:100%; height:110px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color);" alt="Bukti TDS">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(16,185,129,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>Foto TDS Meter Digital</div>`}
            </div>

            <!-- Foto 3: pH -->
            <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:center;">
              <span style="font-size:11px; font-weight:700; color:#f59e0b; display:block; margin-bottom:6px;">3. BUKTI PH AIR (${item.ph})</span>
              ${item.photos && item.photos.ph 
                ? `<img src="${item.photos.ph}" style="width:100%; height:110px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color);" alt="Bukti pH">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(245,158,11,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>Foto pH Meter / Indikator</div>`}
            </div>

            <!-- Foto 4: Temperatur -->
            <div style="background:var(--bg-input); border:1px solid var(--border-color); border-radius:10px; padding:12px; text-align:center;">
              <span style="font-size:11px; font-weight:700; color:#ef4444; display:block; margin-bottom:6px;">4. BUKTI TEMPERATUR (${item.temp} °C)</span>
              ${item.photos && item.photos.temp 
                ? `<img src="${item.photos.temp}" style="width:100%; height:110px; object-fit:cover; border-radius:6px; border:1px solid var(--border-color);" alt="Bukti Temp">`
                : `<div style="height:100px; display:flex; flex-direction:column; align-items:center; justify-content:center; background:rgba(239,68,68,0.06); border-radius:6px; font-size:12px; color:var(--text-dim); gap:4px;"><svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>Foto Termometer Air</div>`}
            </div>
          </div>
        `;
        modalDetailFoto.classList.remove('hidden');
      });
    });
  }

  // Generic modal close
  document.querySelectorAll('.modal-close-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      btn.closest('.modal-overlay').classList.add('hidden');
    });
  });

  document.querySelectorAll('.modal-overlay').forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });


  // Profile forms (AKTIF BERFUNGSI KE BACKEND & DATABASE)
  const formEditProfilePetugas = document.getElementById('formEditProfilePetugas');
  if (formEditProfilePetugas) {
    formEditProfilePetugas.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formEditProfilePetugas.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = 'Menyimpan...';

      const nama = document.getElementById('petugasFullName').value.trim();
      const username = document.getElementById('petugasUsername').value.trim();
      const phone = document.getElementById('petugasWa').value.trim();
      const email = document.getElementById('petugasEmail').value.trim();

      try {
        const res = await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nama, username, phone, email })
        });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showToast(data.message || 'Gagal memperbarui data profil petugas.', 'danger');
          return;
        }

        currentPetugas = data.user;
        syncPetugasDataToUI(currentPetugas);
        showToast('Data profil petugas berhasil disimpan ke database!');
      } catch (err) {
        showToast('Terjadi kesalahan koneksi server.', 'danger');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  const formChangePasswordPetugas = document.getElementById('formChangePasswordPetugas');
  if (formChangePasswordPetugas) {
    formChangePasswordPetugas.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = formChangePasswordPetugas.querySelector('button[type="submit"]');
      const originalText = submitBtn.textContent;

      const currentPassword = document.getElementById('currentPassPetugas').value;
      const newPassword = document.getElementById('newPassPetugas').value;
      const confirmNewPassword = document.getElementById('confirmPassPetugas').value;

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

        showToast('Kata sandi akun petugas berhasil diperbarui di database!');
        formChangePasswordPetugas.reset();
      } catch (err) {
        showToast('Terjadi kesalahan koneksi ke server saat ubah kata sandi.', 'danger');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    });
  }

  // Profile Photo Management for Petugas
  const inputAvatarPhotoPetugas = document.getElementById('inputAvatarPhotoPetugas');
  const profileAvatarBigImgPetugas = document.getElementById('profileAvatarBigImgPetugas');
  const sidebarAvatarImgPetugas = document.getElementById('sidebarAvatarImgPetugas');
  const topbarAvatarImgPetugas = document.getElementById('topbarAvatarImgPetugas');
  const btnRemoveAvatarPetugas = document.getElementById('btnRemoveAvatarPetugas');
  const avatarInitialsPetugas = document.querySelectorAll('.sidebar-user .avatar-initials, .topbar-user .avatar-initials, .profile-avatar-big .avatar-initials');

  function updatePetugasAvatars(dataUrl) {
    if (dataUrl) {
      if (profileAvatarBigImgPetugas) {
        profileAvatarBigImgPetugas.src = dataUrl;
        profileAvatarBigImgPetugas.classList.remove('hidden');
      }
      if (sidebarAvatarImgPetugas) {
        sidebarAvatarImgPetugas.src = dataUrl;
        sidebarAvatarImgPetugas.classList.remove('hidden');
      }
      if (topbarAvatarImgPetugas) {
        topbarAvatarImgPetugas.src = dataUrl;
        topbarAvatarImgPetugas.classList.remove('hidden');
      }
      avatarInitialsPetugas.forEach(el => el.classList.add('hidden'));
      if (btnRemoveAvatarPetugas) btnRemoveAvatarPetugas.classList.remove('hidden');
    } else {
      if (profileAvatarBigImgPetugas) {
        profileAvatarBigImgPetugas.src = '';
        profileAvatarBigImgPetugas.classList.add('hidden');
      }
      if (sidebarAvatarImgPetugas) {
        sidebarAvatarImgPetugas.src = '';
        sidebarAvatarImgPetugas.classList.add('hidden');
      }
      if (topbarAvatarImgPetugas) {
        topbarAvatarImgPetugas.src = '';
        topbarAvatarImgPetugas.classList.add('hidden');
      }
      avatarInitialsPetugas.forEach(el => el.classList.remove('hidden'));
      if (btnRemoveAvatarPetugas) btnRemoveAvatarPetugas.classList.add('hidden');
    }
  }

  try {
    const savedAvatar = localStorage.getItem('pdam_avatar_petugas');
    if (savedAvatar) {
      updatePetugasAvatars(savedAvatar);
    }
  } catch (e) {}

  if (inputAvatarPhotoPetugas) {
    inputAvatarPhotoPetugas.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        showToast('File harus berupa gambar (JPG, PNG, WebP)!', 'danger');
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
          localStorage.setItem('pdam_avatar_petugas', dataUrl);
        } catch (err) {}
        updatePetugasAvatars(dataUrl);
        showToast('Foto profil petugas berhasil diperbarui!');
      };
      reader.readAsDataURL(file);
    });
  }

  if (btnRemoveAvatarPetugas) {
    btnRemoveAvatarPetugas.addEventListener('click', () => {
      try {
        localStorage.removeItem('pdam_avatar_petugas');
      } catch (e) {}
      if (inputAvatarPhotoPetugas) inputAvatarPhotoPetugas.value = '';
      updatePetugasAvatars(null);
      showToast('Foto profil dikembalikan ke inisial default.');
    });
  }

  // Klik user pill di topbar atau sidebar langsung menuju ke tab profil
  const topbarUserPillPetugas = document.getElementById('topbarUserPillPetugas');
  const sidebarUserFooterPetugas = document.getElementById('sidebarUserFooterPetugas');
  [topbarUserPillPetugas, sidebarUserFooterPetugas].forEach(pill => {
    if (pill) {
      pill.addEventListener('click', () => {
        switchSection('section-profil');
      });
    }
  });

  // Logout Modal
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
      showToast('Sesi petugas diakhiri. Mengalihkan ke login...');
      try {
        await fetch('/api/logout', { method: 'POST' });
      } catch (e) {}
      setTimeout(() => {
        window.location.href = '/login';
      }, 500);
    });
  }

  /* =========================================================
     9. INITIAL RENDERS — LOAD DATA DARI SERVER
     ========================================================= */
  loadRiwayatFromServer(() => {
    renderPetugasRecentTable();
    renderRiwayatTable();
  });


  // Log akses dashboard petugas
  fetch('/api/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ aksi: 'Membuka Dashboard Petugas', kategori: 'Autentikasi' })
  }).catch(() => {});

});
