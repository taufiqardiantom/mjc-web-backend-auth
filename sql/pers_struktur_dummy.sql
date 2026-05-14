-- ============================================================
-- Dummy data: Struktur Organisasi PT MJC
-- Jalankan SETELAH pers_struktur_organisasi.sql
-- ============================================================
SET IDENTITY_INSERT pers_jabatan ON;

INSERT INTO pers_jabatan (id, kode_jabatan, nama_jabatan, level_jabatan, kategori, parent_id, is_active, sort_order) VALUES
-- Level 1: Direksi
(1,  'DIR-UT',  'Direktur Utama',            1, 'Direksi',     NULL, 1,  1),
(2,  'DIR-OPS', 'Direktur Operasional',       1, 'Direksi',     1,    1,  2),
(3,  'DIR-KEU', 'Direktur Keuangan',          1, 'Direksi',     1,    1,  3),
(4,  'DIR-MKT', 'Direktur Marketing',         1, 'Direksi',     1,    1,  4),

-- Level 2: Sekretaris Direksi
(5,  'SEK-DIR', 'Sekretaris Direksi',         2, 'Sekretaris',  1,    1,  5),

-- Level 2: Manajer di bawah Dir. Operasional
(6,  'MGR-PRD', 'Manajer Produksi',           2, 'Manajer',     2,    1, 10),
(7,  'MGR-LOG', 'Manajer Logistik',           2, 'Manajer',     2,    1, 11),
(8,  'MGR-HRD', 'Manajer HRD',               2, 'Manajer',     2,    1, 12),

-- Level 2: Manajer di bawah Dir. Keuangan
(9,  'MGR-KEU', 'Manajer Keuangan',           2, 'Manajer',     3,    1, 20),
(10, 'MGR-AKT', 'Manajer Akuntansi',          2, 'Manajer',     3,    1, 21),

-- Level 2: Manajer di bawah Dir. Marketing
(11, 'MGR-MKT', 'Manajer Marketing',          2, 'Manajer',     4,    1, 30),
(12, 'MGR-SAL', 'Manajer Sales',              2, 'Manajer',     4,    1, 31),
(13, 'MGR-CRM', 'Manajer Customer Relation',  2, 'Manajer',     4,    1, 32),

-- Level 3: Supervisor di bawah Manajer Produksi
(14, 'SPV-PRD', 'Supervisor Produksi',        3, 'Supervisor',  6,    1, 40),
(15, 'SPV-QC',  'Supervisor Quality Control', 3, 'Supervisor',  6,    1, 41),

-- Level 3: Supervisor di bawah Manajer Logistik
(16, 'SPV-WRH', 'Supervisor Warehouse',       3, 'Supervisor',  7,    1, 50),
(17, 'SPV-DST', 'Supervisor Distribusi',      3, 'Supervisor',  7,    1, 51),

-- Level 3: Supervisor di bawah Manajer HRD
(18, 'SPV-RCT', 'Supervisor Rekrutmen',       3, 'Supervisor',  8,    1, 60),
(19, 'SPV-TRN', 'Supervisor Training',        3, 'Supervisor',  8,    1, 61),

-- Level 3: Supervisor di bawah Manajer Keuangan
(20, 'SPV-CSH', 'Supervisor Kasir',           3, 'Supervisor',  9,    1, 70),
(21, 'SPV-TAX', 'Supervisor Pajak',           3, 'Supervisor',  9,    1, 71),

-- Level 3: Supervisor di bawah Manajer Akuntansi
(22, 'SPV-AKT', 'Supervisor Akuntansi',       3, 'Supervisor', 10,    1, 80),

-- Level 3: Supervisor di bawah Manajer Marketing
(23, 'SPV-DIG', 'Supervisor Digital Mkt',     3, 'Supervisor', 11,    1, 90),
(24, 'SPV-EVT', 'Supervisor Event',           3, 'Supervisor', 11,    1, 91),

-- Level 3: Supervisor di bawah Manajer Sales
(25, 'SPV-SAL', 'Supervisor Sales Area',      3, 'Supervisor', 12,    1,100),

-- Level 4: Koordinator
(26, 'KOR-PRD', 'Koordinator Produksi',       4, 'Koordinator',14,    1,110),
(27, 'KOR-QC',  'Koordinator QC',             4, 'Koordinator',15,    1,111),
(28, 'KOR-WRH', 'Koordinator Gudang',         4, 'Koordinator',16,    1,120),
(29, 'KOR-DST', 'Koordinator Pengiriman',     4, 'Koordinator',17,    1,121),
(30, 'KOR-SAL', 'Koordinator Sales',          4, 'Koordinator',25,    1,130),

-- Level 5: Staff
(31, 'STF-PRD', 'Staff Produksi',             5, 'Staff',      26,    1,200),
(32, 'STF-QC',  'Staff Quality Control',      5, 'Staff',      27,    1,201),
(33, 'STF-WRH', 'Staff Gudang',               5, 'Staff',      28,    1,210),
(34, 'STF-DST', 'Staff Pengiriman',           5, 'Staff',      29,    1,211),
(35, 'STF-HRD', 'Staff HRD',                 5, 'Staff',      18,    1,220),
(36, 'STF-TRN', 'Staff Training',             5, 'Staff',      19,    1,221),
(37, 'STF-KEU', 'Staff Keuangan',             5, 'Staff',      20,    1,230),
(38, 'STF-TAX', 'Staff Pajak',               5, 'Staff',      21,    1,231),
(39, 'STF-AKT', 'Staff Akuntansi',           5, 'Staff',      22,    1,240),
(40, 'STF-MKT', 'Staff Marketing',           5, 'Staff',      23,    1,250),
(41, 'STF-EVT', 'Staff Event',               5, 'Staff',      24,    1,251),
(42, 'STF-SAL', 'Staff Sales',               5, 'Staff',      30,    1,260),
(43, 'STF-CRM', 'Staff Customer Relation',   5, 'Staff',      13,    1,270);

SET IDENTITY_INSERT pers_jabatan OFF;

-- ============================================================
-- Departemen
-- ============================================================
SET IDENTITY_INSERT pers_departemen ON;

INSERT INTO pers_departemen (id, kode_dept, nama_dept, jabatan_id, is_active, sort_order) VALUES
(1, 'DEPT-PRD', 'Departemen Produksi',          6,  1, 10),
(2, 'DEPT-LOG', 'Departemen Logistik',           7,  1, 20),
(3, 'DEPT-HRD', 'Departemen HRD',               8,  1, 30),
(4, 'DEPT-KEU', 'Departemen Keuangan',           9,  1, 40),
(5, 'DEPT-AKT', 'Departemen Akuntansi',         10,  1, 50),
(6, 'DEPT-MKT', 'Departemen Marketing',         11,  1, 60),
(7, 'DEPT-SAL', 'Departemen Sales',             12,  1, 70),
(8, 'DEPT-CRM', 'Departemen Customer Relation', 13,  1, 80);

SET IDENTITY_INSERT pers_departemen OFF;

-- ============================================================
-- Bagian
-- ============================================================
SET IDENTITY_INSERT pers_bagian ON;

INSERT INTO pers_bagian (id, kode_bagian, nama_bagian, dept_id, jabatan_id, is_active, sort_order) VALUES
-- Produksi
(1,  'BAG-PRD-A',  'Produksi Line A',       1, 14, 1, 10),
(2,  'BAG-PRD-B',  'Produksi Line B',       1, 14, 1, 11),
(3,  'BAG-QC',     'Quality Control',       1, 15, 1, 20),
-- Logistik
(4,  'BAG-WRH-IN', 'Gudang Penerimaan',     2, 16, 1, 30),
(5,  'BAG-WRH-OUT','Gudang Pengiriman',     2, 16, 1, 31),
(6,  'BAG-DST',    'Distribusi',            2, 17, 1, 40),
-- HRD
(7,  'BAG-RCT',    'Rekrutmen',             3, 18, 1, 50),
(8,  'BAG-TRN',    'Pelatihan & Pengembangan', 3, 19, 1, 51),
(9,  'BAG-PAY',    'Penggajian',            3, 18, 1, 52),
-- Keuangan
(10, 'BAG-CSH',    'Kasir',                 4, 20, 1, 60),
(11, 'BAG-TAX',    'Perpajakan',            4, 21, 1, 61),
(12, 'BAG-BGT',    'Anggaran & Budget',     4, 20, 1, 62),
-- Akuntansi
(13, 'BAG-AKT-AP', 'Account Payable',       5, 22, 1, 70),
(14, 'BAG-AKT-AR', 'Account Receivable',    5, 22, 1, 71),
(15, 'BAG-RPT',    'Pelaporan Keuangan',    5, 22, 1, 72),
-- Marketing
(16, 'BAG-DIG',    'Digital Marketing',     6, 23, 1, 80),
(17, 'BAG-EVT',    'Event & Promosi',       6, 24, 1, 81),
(18, 'BAG-BRD',    'Branding & Kreatif',    6, 23, 1, 82),
-- Sales
(19, 'BAG-SAL-A',  'Sales Area Jawa',       7, 25, 1, 90),
(20, 'BAG-SAL-B',  'Sales Area Luar Jawa',  7, 25, 1, 91),
(21, 'BAG-SAL-ONL','Sales Online',          7, 25, 1, 92),
-- CRM
(22, 'BAG-CS',     'Customer Service',      8, 13, 1,100),
(23, 'BAG-AFT',    'After Sales',           8, 13, 1,101);

SET IDENTITY_INSERT pers_bagian OFF;
