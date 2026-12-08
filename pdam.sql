-- ========================================================
-- Database SQL Export untuk phpMyAdmin (MySQL / MariaDB)
-- Sistem Pelaporan Kualitas Air PDAM Tirta Keumeuneng
-- ========================================================

-- 1. Buat Database jika belum ada
CREATE DATABASE IF NOT EXISTS `pdam_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `pdam_db`;

-- 2. Hapus tabel jika sudah ada (opsional)
DROP TABLE IF EXISTS `log_aktivitas`;
DROP TABLE IF EXISTS `kualitas_air`;
DROP TABLE IF EXISTS `users`;

-- 3. Struktur Tabel `users` dengan tipe VARCHAR(n) & batasan CHECK
CREATE TABLE `users` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` VARCHAR(10) NOT NULL DEFAULT 'user',
  `nama` VARCHAR(100) NOT NULL,
  `nip` VARCHAR(50) DEFAULT NULL,
  `divisi` VARCHAR(20) NOT NULL DEFAULT 'Petugas',
  `email` VARCHAR(100) DEFAULT '',
  `phone` VARCHAR(25) DEFAULT '',
  `status` VARCHAR(15) NOT NULL DEFAULT 'Aktif',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_username` (`username`),
  UNIQUE KEY `idx_nip` (`nip`),
  KEY `idx_role_status` (`role`, `status`),
  CONSTRAINT `chk_users_username_len` CHECK (CHAR_LENGTH(TRIM(`username`)) >= 3 AND CHAR_LENGTH(`username`) <= 50),
  CONSTRAINT `chk_users_password_len` CHECK (CHAR_LENGTH(`password`) >= 6 AND CHAR_LENGTH(`password`) <= 255),
  CONSTRAINT `chk_users_role` CHECK (`role` IN ('admin', 'user')),
  CONSTRAINT `chk_users_nama_len` CHECK (CHAR_LENGTH(TRIM(`nama`)) >= 1 AND CHAR_LENGTH(`nama`) <= 100),
  CONSTRAINT `chk_users_nip_len` CHECK (`nip` IS NULL OR CHAR_LENGTH(`nip`) <= 50),
  CONSTRAINT `chk_users_divisi` CHECK (`divisi` IN ('Admin', 'Petugas')),
  CONSTRAINT `chk_users_email_len` CHECK (`email` IS NULL OR CHAR_LENGTH(`email`) <= 100),
  CONSTRAINT `chk_users_phone_len` CHECK (`phone` IS NULL OR CHAR_LENGTH(`phone`) <= 25),
  CONSTRAINT `chk_users_status` CHECK (`status` IN ('Aktif', 'Nonaktif'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Data Awal Akun (Password terenkripsi bcrypt)
-- Password 'admin': admin123
-- Password 'petugas', 'rian', 'siti', 'herman': pdam1234
INSERT INTO `users` (`id`, `username`, `password`, `role`, `nama`, `nip`, `divisi`, `status`, `created_at`) VALUES
(1, 'admin', '$2b$10$VJcjnQ7cOpBhYxctVGN5uODRFIBd7ENdTI/EZrtIDG79eTaTPbu2i', 'admin', 'Admin Utama', '19850101 201001 1 001', 'Admin', 'Aktif', '2026-10-28 05:22:56'),
(2, 'petugas', '$2b$10$4zUOkfBJ/WUi5/pJAecEKOmLPWxCtgRCxAr3Q7gElX7rQ6McK1.Ga', 'user', 'Ahmad Fauzi, S.Si.', '19890412 201503 1 002', 'Petugas', 'Aktif', '2026-10-28 05:22:56'),
(3, 'rian', '$2b$10$VV1FYtRTcnW7kRVXPQ3UO.v1agdRGG.8ZmKTfIIxzZZMtBSqgGiqy', 'user', 'Muhammad Rian, A.Md.', '19920824 201801 1 004', 'Petugas', 'Aktif', '2026-10-28 05:22:56'),
(4, 'siti', '$2b$10$7quyJttmNZdpWBAMgi/AtOFp0RSNxjjT1Cg25pr2lDxUKhbYj8x2S', 'user', 'Siti Nurhaliza, S.T.', '19941105 202012 2 001', 'Petugas', 'Aktif', '2026-10-28 05:22:56'),
(5, 'herman', '$2b$10$310qATbVHFvtwJSaFJWB0OQNVfmpSJCjOGAxlzDcgDGWKR94Yitl.', 'user', 'Herman Syahputra', '19870315 201402 1 001', 'Petugas', 'Aktif', '2026-10-28 05:22:56');

-- 5. Struktur Tabel `kualitas_air` dengan tipe VARCHAR(n) & batasan CHECK
CREATE TABLE `kualitas_air` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `no_sample` VARCHAR(50) NOT NULL,
  `waktu` VARCHAR(60) NOT NULL,
  `lokasi` VARCHAR(20) NOT NULL,
  `turbidity` DOUBLE NOT NULL,
  `tds` DOUBLE NOT NULL,
  `ph` DOUBLE NOT NULL,
  `temp` DOUBLE NOT NULL,
  `petugas` VARCHAR(100) NOT NULL,
  `petugas_id` INT(11) DEFAULT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'Memenuhi Baku Mutu',
  `catatan` VARCHAR(1000) NOT NULL DEFAULT '',
  `foto_turbidity` LONGTEXT,
  `foto_tds` LONGTEXT,
  `foto_ph` LONGTEXT,
  `foto_temp` LONGTEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_no_sample` (`no_sample`),
  KEY `idx_kualitas_petugas_id` (`petugas_id`),
  KEY `idx_kualitas_lokasi` (`lokasi`),
  KEY `idx_kualitas_status` (`status`),
  CONSTRAINT `fk_kualitas_petugas` FOREIGN KEY (`petugas_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_no_sample_len` CHECK (CHAR_LENGTH(TRIM(`no_sample`)) >= 3 AND CHAR_LENGTH(`no_sample`) <= 50),
  CONSTRAINT `chk_waktu_len` CHECK (CHAR_LENGTH(TRIM(`waktu`)) >= 1 AND CHAR_LENGTH(`waktu`) <= 60),
  CONSTRAINT `chk_lokasi` CHECK (`lokasi` IN ('WTP 1', 'WTP 2', 'WTP 3', 'WTP 4')),
  CONSTRAINT `chk_petugas_len` CHECK (CHAR_LENGTH(TRIM(`petugas`)) >= 1 AND CHAR_LENGTH(`petugas`) <= 100),
  CONSTRAINT `chk_kualitas_status` CHECK (`status` IN ('Memenuhi Baku Mutu', 'Perhatian / Anomali')),
  CONSTRAINT `chk_catatan_len` CHECK (CHAR_LENGTH(`catatan`) <= 1000),
  CONSTRAINT `chk_turbidity_range` CHECK (`turbidity` >= 0 AND `turbidity` <= 5000),
  CONSTRAINT `chk_tds_range` CHECK (`tds` >= 0 AND `tds` <= 50000),
  CONSTRAINT `chk_ph_range` CHECK (`ph` >= 0 AND `ph` <= 14),
  CONSTRAINT `chk_temp_range` CHECK (`temp` >= -10 AND `temp` <= 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Struktur Tabel `log_aktivitas` dengan tipe VARCHAR(n) & batasan CHECK
CREATE TABLE `log_aktivitas` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `waktu` VARCHAR(60) NOT NULL,
  `user` VARCHAR(100) NOT NULL,
  `user_id` INT(11) DEFAULT NULL,
  `aksi` VARCHAR(500) NOT NULL,
  `kategori` VARCHAR(30) NOT NULL DEFAULT 'Sistem',
  `ip` VARCHAR(45) NOT NULL DEFAULT '-',
  `status` VARCHAR(20) NOT NULL DEFAULT 'Sukses',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_log_user_id` (`user_id`),
  KEY `idx_log_kategori` (`kategori`),
  CONSTRAINT `fk_log_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `chk_log_waktu_len` CHECK (CHAR_LENGTH(TRIM(`waktu`)) >= 1 AND CHAR_LENGTH(`waktu`) <= 60),
  CONSTRAINT `chk_log_user_len` CHECK (CHAR_LENGTH(TRIM(`user`)) >= 1 AND CHAR_LENGTH(`user`) <= 100),
  CONSTRAINT `chk_log_aksi_len` CHECK (CHAR_LENGTH(TRIM(`aksi`)) >= 1 AND CHAR_LENGTH(`aksi`) <= 500),
  CONSTRAINT `chk_log_kategori` CHECK (`kategori` IN ('Autentikasi', 'Input Data', 'Manajemen User', 'Laporan Kerusakan', 'Sistem')),
  CONSTRAINT `chk_log_ip_len` CHECK (CHAR_LENGTH(`ip`) <= 45),
  CONSTRAINT `chk_log_status` CHECK (`status` IN ('Sukses', 'Gagal', 'Peringatan'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;
