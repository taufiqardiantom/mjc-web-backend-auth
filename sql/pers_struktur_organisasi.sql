-- ============================================================
-- Struktur Organisasi Personalia
-- Database: dbAuth
-- Prefix: pers_*
-- ============================================================

-- 1. Jabatan (self-referential → mendukung org chart hierarchy)
-- level_jabatan: 1=Direksi, 2=Manajer/Sekretaris, 3=Supervisor, 4=Koordinator, 5=Staff
-- parent_id: jabatan atasan langsung (untuk tree/chart)
CREATE TABLE pers_jabatan (
  id            INT          IDENTITY(1,1) PRIMARY KEY,
  kode_jabatan  VARCHAR(20)  NOT NULL,
  nama_jabatan  VARCHAR(100) NOT NULL,
  level_jabatan TINYINT      NOT NULL DEFAULT 5,
  kategori      VARCHAR(30)  NOT NULL DEFAULT 'Staff',
  parent_id     INT          NULL,
  is_active     BIT          NOT NULL DEFAULT 1,
  sort_order    INT          NOT NULL DEFAULT 0,
  created_at    DATETIME     NOT NULL DEFAULT GETDATE(),
  updated_at    DATETIME     NULL,
  CONSTRAINT UQ_pers_jabatan_kode   UNIQUE (kode_jabatan),
  CONSTRAINT FK_pers_jabatan_parent FOREIGN KEY (parent_id)
    REFERENCES pers_jabatan(id)
);

CREATE INDEX IX_pers_jabatan_parent  ON pers_jabatan (parent_id);
CREATE INDEX IX_pers_jabatan_level   ON pers_jabatan (level_jabatan, sort_order);

-- 2. Departemen (dikepalai oleh jabatan level Manajer)
CREATE TABLE pers_departemen (
  id           INT          IDENTITY(1,1) PRIMARY KEY,
  kode_dept    VARCHAR(20)  NOT NULL,
  nama_dept    VARCHAR(100) NOT NULL,
  jabatan_id   INT          NULL,         -- FK ke pers_jabatan (kepala/manajer dept)
  is_active    BIT          NOT NULL DEFAULT 1,
  sort_order   INT          NOT NULL DEFAULT 0,
  created_at   DATETIME     NOT NULL DEFAULT GETDATE(),
  updated_at   DATETIME     NULL,
  CONSTRAINT UQ_pers_departemen_kode UNIQUE (kode_dept),
  CONSTRAINT FK_pers_departemen_jabatan FOREIGN KEY (jabatan_id)
    REFERENCES pers_jabatan(id)
);

CREATE INDEX IX_pers_departemen_jabatan ON pers_departemen (jabatan_id);

-- 3. Bagian (di bawah Departemen, dikepalai oleh jabatan level Supervisor)
CREATE TABLE pers_bagian (
  id           INT          IDENTITY(1,1) PRIMARY KEY,
  kode_bagian  VARCHAR(20)  NOT NULL,
  nama_bagian  VARCHAR(100) NOT NULL,
  dept_id      INT          NULL,         -- FK ke pers_departemen
  jabatan_id   INT          NULL,         -- FK ke pers_jabatan (kepala bagian/supervisor)
  is_active    BIT          NOT NULL DEFAULT 1,
  sort_order   INT          NOT NULL DEFAULT 0,
  created_at   DATETIME     NOT NULL DEFAULT GETDATE(),
  updated_at   DATETIME     NULL,
  CONSTRAINT UQ_pers_bagian_kode UNIQUE (kode_bagian),
  CONSTRAINT FK_pers_bagian_dept    FOREIGN KEY (dept_id)   REFERENCES pers_departemen(id),
  CONSTRAINT FK_pers_bagian_jabatan FOREIGN KEY (jabatan_id) REFERENCES pers_jabatan(id)
);

CREATE INDEX IX_pers_bagian_dept    ON pers_bagian (dept_id);
CREATE INDEX IX_pers_bagian_jabatan ON pers_bagian (jabatan_id);

-- ============================================================
-- Catatan relasi untuk org chart:
--
-- Direksi (level 1, parent_id=NULL)
--   └─ Sekretaris      (level 2, parent_id → Direksi.id)
--   └─ Manajer A       (level 2, parent_id → Direksi.id) ─── Departemen A
--        └─ Supervisor  (level 3, parent_id → Manajer A.id) ─ Bagian A1
--             └─ Koordinator (level 4)
--                  └─ Staff Admin (level 5, parent_id → Koordinator atau Manajer)
--
-- Untuk chart: query pers_jabatan + pers_departemen + pers_bagian
-- Node = jabatan + dept + bagian; edge = parent_id + FK dept/bagian
-- ============================================================
