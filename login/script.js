/**
 * LOGIN INTERACTION SCRIPT
 * Perumda Air Minum Kota Langsa (PDAM Tirta Keumuneng)
 * Otentikasi Terintegrasi Backend & Database Sesuai Role Akun
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const loginForm = document.getElementById('loginForm');
  const usernameInput = document.getElementById('usernameInput');
  const passwordInput = document.getElementById('passwordInput');
  const submitBtn = document.getElementById('submitBtn');
  const btnText = submitBtn.querySelector('.btn-text');
  const btnLoader = submitBtn.querySelector('.btn-loader');
  const alertBox = document.getElementById('alertBox');

  // Password Toggle Elements
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const eyeIcon = document.getElementById('eyeIcon');
  const eyeOffIcon = document.getElementById('eyeOffIcon');

  // Modal Elements
  const laporAdminBtn = document.getElementById('laporAdminBtn');
  const adminModal = document.getElementById('adminModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const confirmModalBtn = document.getElementById('confirmModalBtn');

  /* =======================================================
     1. TOGGLE PASSWORD VISIBILITY
     ======================================================= */
  if (togglePasswordBtn && passwordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = passwordInput.getAttribute('type') === 'password';
      
      if (isPassword) {
        passwordInput.setAttribute('type', 'text');
        eyeIcon.classList.add('hidden');
        eyeOffIcon.classList.remove('hidden');
        togglePasswordBtn.setAttribute('aria-label', 'Sembunyikan password');
      } else {
        passwordInput.setAttribute('type', 'password');
        eyeIcon.classList.remove('hidden');
        eyeOffIcon.classList.add('hidden');
        togglePasswordBtn.setAttribute('aria-label', 'Lihat password');
      }
    });
  }

  /* =======================================================
     2. ALERT HELPER FUNCTION
     ======================================================= */
  function showAlert(message, type = 'error') {
    alertBox.textContent = message;
    alertBox.className = `alert-box ${type}`;
    alertBox.style.display = 'block';
    
    // Auto-scroll into view if on small screens
    alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideAlert() {
    alertBox.style.display = 'none';
    alertBox.className = 'alert-box';
    alertBox.textContent = '';
  }

  // Clear alert on user typing
  [usernameInput, passwordInput].forEach(input => {
    input.addEventListener('input', () => {
      if (alertBox.classList.contains('error')) {
        hideAlert();
      }
    });
  });

  // Periksa apakah diarahkan ke halaman login karena akun dinonaktifkan
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('error') === 'deactivated') {
    showAlert('Akun Anda telah dinonaktifkan oleh Administrator. Silakan hubungi admin.', 'error');
  }

  /* =======================================================
     3. FORM SUBMISSION & BACKEND AUTHENTICATION
     ======================================================= */
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const username = usernameInput.value.trim();
      const password = passwordInput.value;

      // Basic client-side check
      if (!username) {
        showAlert('Silakan masukkan username Anda.', 'error');
        usernameInput.focus();
        return;
      }

      if (!password) {
        showAlert('Silakan masukkan password Anda.', 'error');
        passwordInput.focus();
        return;
      }

      // Mulai indikator loading
      hideAlert();
      setLoadingState(true);

      try {
        // Kirim kredensial ke endpoint backend
        const response = await fetch('/api/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify({ username, password })
        });
        console.log(response);

        const result = await response.json().catch(() => ({}));
        console.log(result);

        if (response.ok && result.success) {
          showAlert('Login berhasil! Mengalihkan ke dashboard...', 'success');
          // Alihkan otomatis sesuai URL dashboard yang ditentukan backend
          setTimeout(() => {
            window.location.href = result.redirect || (result.role === 'admin' ? '/admin/dashboard' : '/user/dashboard');
          }, 600);
        } else {
          setLoadingState(false);
          // Tampilkan pesan kesalahan generik sesuai ketentuan
          showAlert(result.message || 'Username atau password salah.', 'error');
          passwordInput.value = '';
          passwordInput.focus();
        }
      } catch (err) {
        setLoadingState(false);
        showAlert('Terjadi gangguan koneksi ke server. Silakan coba lagi.', 'error');
      }
    });
  }

  function setLoadingState(isLoading) {
    if (isLoading) {
      submitBtn.disabled = true;
      btnText.classList.add('hidden');
      btnLoader.classList.remove('hidden');
    } else {
      submitBtn.disabled = false;
      btnText.classList.remove('hidden');
      btnLoader.classList.add('hidden');
    }
  }

  /* =======================================================
     4. MODAL: LAPOR ADMIN
     ======================================================= */
  function openModal() {
    adminModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // prevent background scrolling
  }

  function closeModal() {
    adminModal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  if (laporAdminBtn) {
    laporAdminBtn.addEventListener('click', openModal);
  }

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', closeModal);
  }

  if (confirmModalBtn) {
    confirmModalBtn.addEventListener('click', closeModal);
  }

  // Close modal when clicking on backdrop
  if (adminModal) {
    adminModal.addEventListener('click', (e) => {
      if (e.target === adminModal) {
        closeModal();
      }
    });
  }

  // Close modal with ESC key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !adminModal.classList.contains('hidden')) {
      closeModal();
    }
  });

});
