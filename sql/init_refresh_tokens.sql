-- ============================================================
-- Auth Service — Refresh Token Table
-- Database: dbAuth  (SQL Server 2014)
-- ============================================================

USE dbAuth;
GO

IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='auth_refresh_tokens' AND xtype='U')
BEGIN
  CREATE TABLE auth_refresh_tokens (
    id          INT           IDENTITY(1,1) PRIMARY KEY,
    user_id     INT           NOT NULL,
    token_hash  VARCHAR(64)   NOT NULL UNIQUE,   -- SHA-256 hash dari token
    expires_at  DATETIME      NOT NULL,
    revoked     BIT           NOT NULL DEFAULT 0,
    created_at  DATETIME      NOT NULL DEFAULT GETDATE(),

    CONSTRAINT FK_refresh_user FOREIGN KEY (user_id) REFERENCES auth_users(id) ON DELETE CASCADE
  );

  CREATE INDEX IX_refresh_token_hash ON auth_refresh_tokens (token_hash);
  CREATE INDEX IX_refresh_user_id    ON auth_refresh_tokens (user_id);

  PRINT 'Tabel auth_refresh_tokens dibuat.';
END
GO

-- Auto-cleanup expired/revoked tokens (job harian, panggil manual atau via SQL Agent)
IF NOT EXISTS (SELECT * FROM sysobjects WHERE name='proc_cleanup_refresh_tokens' AND xtype='P')
BEGIN
  EXEC('
    CREATE PROCEDURE proc_cleanup_refresh_tokens AS
    BEGIN
      DELETE FROM auth_refresh_tokens
      WHERE expires_at < GETDATE() OR revoked = 1;
      PRINT CAST(@@ROWCOUNT AS VARCHAR) + '' token dihapus.'';
    END
  ');
  PRINT 'Stored procedure proc_cleanup_refresh_tokens dibuat.';
END
GO

PRINT 'Auth Service SQL init selesai.';
GO
