-- ========================================================
-- Database SQL Export untuk phpMyAdmin (MySQL / MariaDB)
-- Sistem Pelaporan Kualitas Air PDAM Tirta Keumeuneng
-- ========================================================

-- 1. Buat Database jika belum ada
CREATE DATABASE IF NOT EXISTS `pdam_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `pdam_db`;

-- 2. Hapus tabel jika sudah ada (opsional)
DROP TABLE IF EXISTS `users`;

-- 3. Struktur Tabel `users`
CREATE TABLE `users` (
  `id` INT(11) NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `role` ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  `nama` VARCHAR(100) NOT NULL,
  `nip` VARCHAR(50) DEFAULT NULL,
  `divisi` VARCHAR(100) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Data Awal Akun (Password terenkripsi bcrypt)
-- Password 'admin': admin123
-- Password 'petugas', 'rian', 'siti', 'herman': pdam1234
INSERT INTO `users` (`id`, `username`, `password`, `role`, `nama`, `nip`, `divisi`, `created_at`) VALUES
(1, 'admin', '$2b$10$VJcjnQ7cOpBhYxctVGN5uODRFIBd7ENdTI/EZrtIDG79eTaTPbu2i', 'admin', 'Admin Utama', '19850101 201001 1 001', 'Admin', '2026-10-28 05:22:56'),
(2, 'petugas', '$2b$10$4zUOkfBJ/WUi5/pJAecEKOmLPWxCtgRCxAr3Q7gElX7rQ6McK1.Ga', 'user', 'Ahmad Fauzi, S.Si.', '19890412 201503 1 002', 'Petugas', '2026-10-28 05:22:56'),
(3, 'rian', '$2b$10$VV1FYtRTcnW7kRVXPQ3UO.v1agdRGG.8ZmKTfIIxzZZMtBSqgGiqy', 'user', 'Muhammad Rian, A.Md.', '19920824 201801 1 004', 'Petugas', '2026-10-28 05:22:56'),
(4, 'siti', '$2b$10$7quyJttmNZdpWBAMgi/AtOFp0RSNxjjT1Cg25pr2lDxUKhbYj8x2S', 'user', 'Siti Nurhaliza, S.T.', '19941105 202012 2 001', 'Petugas', '2026-10-28 05:22:56'),
(5, 'herman', '$2b$10$310qATbVHFvtwJSaFJWB0OQNVfmpSJCjOGAxlzDcgDGWKR94Yitl.', 'user', 'Herman Syahputra', '19870315 201402 1 001', 'Petugas', '2026-10-28 05:22:56');

COMMIT;
