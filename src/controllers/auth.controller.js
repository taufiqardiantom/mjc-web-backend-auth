const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const crypto  = require('crypto');
const { getPool, sql } = require('../config/database');

// ── Token helpers ─────────────────────────────────────────────────────────────
const ACCESS_EXPIRES  = process.env.JWT_EXPIRES_IN        || '8h';
const REFRESH_DAYS    = parseInt(process.env.REFRESH_TOKEN_DAYS) || 30;

function makeAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: ACCESS_EXPIRES });
}

function makeRefreshToken() {
  return crypto.randomBytes(64).toString('hex');  // 128-char hex string
}

async function saveRefreshToken(pool, userId, rawToken) {
  const hashed  = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expires = new Date(Date.now() + REFRESH_DAYS * 86400_000);

  // Hapus token lama milik user yang sama (1 active refresh token per user)
  await pool.request()
    .input('userId', sql.Int, userId)
    .query('DELETE FROM auth_refresh_tokens WHERE user_id = @userId');

  await pool.request()
    .input('userId',    sql.Int,      userId)
    .input('token',     sql.VarChar,  hashed)
    .input('expiresAt', sql.DateTime, expires)
    .query(`
      INSERT INTO auth_refresh_tokens (user_id, token_hash, expires_at)
      VALUES (@userId, @token, @expiresAt)
    `);
}

// ── Karyawan linked-server helper ─────────────────────────────────────────────
async function fetchKaryawan(pool, nik) {
  if (!nik) return null;
  try {
    const r = await pool.request()
      .input('nik', sql.VarChar(50), nik)
      .query(`
        SELECT TOP 1 nik, nama, nama_jabatan, nama_bagian, sta_pimpinan, nama_job, status_ker
        FROM [192.168.54.2].db_personaliamjc.dbo.v_detail_karyawan
        WHERE nik = @nik
      `);
    return r.recordset[0] || null;
  } catch {
    return null; // linked server tidak terjangkau
  }
}

// ── POST /api/auth/login ──────────────────────────────────────────────────────
async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    if (!username || !password)
      return res.status(400).json({ message: 'Username dan password wajib diisi' });

    const pool = await getPool();
    const result = await pool.request()
      .input('login', sql.VarChar, username)
      .query('SELECT id, username, password, full_name, email, nik, is_active FROM auth_users WHERE username = @login OR nik = @login');

    const user = result.recordset[0];
    if (!user) return res.status(401).json({ message: 'Username/NIK atau password salah' });
    if (!user.is_active) return res.status(403).json({ message: 'Akun tidak aktif' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Username/NIK atau password salah' });

    const payload = { id: user.id, username: user.username, full_name: user.full_name };
    const accessToken  = makeAccessToken(payload);
    const refreshToken = makeRefreshToken();
    await saveRefreshToken(pool, user.id, refreshToken);

    // Update last_seen
    pool.request().input('id', sql.Int, user.id)
      .query('UPDATE auth_users SET last_seen = GETDATE() WHERE id = @id').catch(() => {});

    const karyawan = await fetchKaryawan(pool, user.nik);

    res.json({
      token:         accessToken,
      refresh_token: refreshToken,
      expires_in:    ACCESS_EXPIRES,
      user: {
        id: user.id, username: user.username, full_name: user.full_name,
        email: user.email, nik: user.nik,
        ...(karyawan && {
          nama: karyawan.nama, nama_jabatan: karyawan.nama_jabatan,
          nama_bagian: karyawan.nama_bagian, nama_job: karyawan.nama_job,
          sta_pimpinan: karyawan.sta_pimpinan, status_ker: karyawan.status_ker,
        }),
      },
    });
  } catch (err) { next(err); }
}

// ── POST /api/auth/refresh ────────────────────────────────────────────────────
async function refresh(req, res, next) {
  try {
    const { refresh_token } = req.body;
    if (!refresh_token)
      return res.status(400).json({ message: 'refresh_token wajib diisi' });

    const hashed = crypto.createHash('sha256').update(refresh_token).digest('hex');
    const pool   = await getPool();

    const result = await pool.request()
      .input('token', sql.VarChar, hashed)
      .query(`
        SELECT rt.user_id, rt.expires_at, rt.revoked,
               u.username, u.full_name, u.is_active
        FROM auth_refresh_tokens rt
        JOIN auth_users u ON u.id = rt.user_id
        WHERE rt.token_hash = @token
      `);

    const row = result.recordset[0];
    if (!row)                         return res.status(401).json({ message: 'Refresh token tidak valid' });
    if (row.revoked)                  return res.status(401).json({ message: 'Refresh token sudah dicabut' });
    if (new Date(row.expires_at) < new Date()) return res.status(401).json({ message: 'Refresh token sudah kadaluarsa, silakan login ulang' });
    if (!row.is_active)               return res.status(403).json({ message: 'Akun tidak aktif' });

    const payload = { id: row.user_id, username: row.username, full_name: row.full_name };
    const newAccessToken  = makeAccessToken(payload);
    const newRefreshToken = makeRefreshToken();
    await saveRefreshToken(pool, row.user_id, newRefreshToken);

    res.json({
      token:         newAccessToken,
      refresh_token: newRefreshToken,
      expires_in:    ACCESS_EXPIRES,
    });
  } catch (err) { next(err); }
}

// ── POST /api/auth/logout ─────────────────────────────────────────────────────
async function logout(req, res, next) {
  try {
    const { refresh_token } = req.body;
    if (refresh_token) {
      const hashed = crypto.createHash('sha256').update(refresh_token).digest('hex');
      const pool   = await getPool();
      await pool.request()
        .input('token', sql.VarChar, hashed)
        .query('UPDATE auth_refresh_tokens SET revoked = 1 WHERE token_hash = @token');
    }
    res.json({ message: 'Logout berhasil' });
  } catch (err) { next(err); }
}

// ── GET /api/auth/me ──────────────────────────────────────────────────────────
async function me(req, res, next) {
  try {
    const pool = await getPool();
    const userResult = await pool.request()
      .input('id', sql.Int, req.user.id)
      .query('SELECT id, username, full_name, email, nik, is_active FROM auth_users WHERE id = @id');

    const user = userResult.recordset[0];
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

    const karyawan = await fetchKaryawan(pool, user.nik);

    const menuResult = await pool.request()
      .input('userId', sql.Int, req.user.id)
      .query(`
        ;WITH GrantedMenus AS (
          SELECT DISTINCT menu_id FROM (
            SELECT rm.menu_id FROM auth_role_menus rm
            JOIN auth_user_roles ur ON rm.role_id = ur.role_id WHERE ur.user_id = @userId
            UNION
            SELECT um.menu_id FROM auth_user_menus um WHERE um.user_id = @userId AND um.is_granted = 1
          ) G
          WHERE menu_id NOT IN (
            SELECT menu_id FROM auth_user_menus WHERE user_id = @userId AND is_granted = 0
          )
        ),
        Ancestors AS (
          SELECT m.parent_id AS id FROM auth_menus m
          JOIN GrantedMenus g ON m.id = g.menu_id WHERE m.parent_id IS NOT NULL
          UNION ALL
          SELECT m.parent_id FROM auth_menus m
          JOIN Ancestors a ON m.id = a.id WHERE m.parent_id IS NOT NULL
        )
        SELECT DISTINCT m.id, m.menu_name, m.menu_code, m.parent_id, m.icon, m.route_path, m.sort_order
        FROM auth_menus m
        WHERE m.is_active = 1
          AND (m.id IN (SELECT menu_id FROM GrantedMenus) OR m.id IN (SELECT id FROM Ancestors WHERE id IS NOT NULL))
        ORDER BY m.sort_order, m.id
      `);

    res.json({
      user: {
        ...user,
        ...(karyawan && {
          nama: karyawan.nama, nama_jabatan: karyawan.nama_jabatan,
          nama_bagian: karyawan.nama_bagian, nama_job: karyawan.nama_job,
          sta_pimpinan: karyawan.sta_pimpinan, status_ker: karyawan.status_ker,
        }),
      },
      menus: menuResult.recordset,
    });
  } catch (err) { next(err); }
}

// ── POST /api/auth/register ───────────────────────────────────────────────────
async function register(req, res, next) {
  try {
    const { username, password, full_name, email, nik } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'Username dan password wajib diisi' });
    if (password.length < 6)    return res.status(400).json({ message: 'Password minimal 6 karakter' });
    if (!nik?.trim())            return res.status(400).json({ message: 'NIK wajib diisi' });

    const pool = await getPool();
    const nikCheck = await pool.request()
      .input('nik', sql.VarChar(50), String(nik).trim())
      .query(`SELECT TOP 1 nik FROM [192.168.54.2].db_personaliamjc.dbo.v_detail_karyawan WHERE nik = @nik`);

    if (!nikCheck.recordset.length)
      return res.status(403).json({ message: 'Register Gagal.. Hubungi IT..' });

    const hash   = await bcrypt.hash(password, 10);
    const result = await pool.request()
      .input('username',  sql.VarChar, username)
      .input('password',  sql.VarChar, hash)
      .input('full_name', sql.VarChar, full_name || null)
      .input('email',     sql.VarChar, email     || null)
      .input('nik',       sql.VarChar, String(nik).trim())
      .query(`
        INSERT INTO auth_users (username, password, full_name, email, nik)
        OUTPUT INSERTED.id, INSERTED.username, INSERTED.full_name, INSERTED.email, INSERTED.nik
        VALUES (@username, @password, @full_name, @email, @nik)
      `);

    res.status(201).json({ message: 'Registrasi berhasil', user: result.recordset[0] });
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ message: 'Username sudah digunakan' });
    next(err);
  }
}

// ── PATCH /api/auth/profile ───────────────────────────────────────────────────
async function updateProfile(req, res, next) {
  try {
    const { full_name, email, nik } = req.body;
    const pool = await getPool();
    await pool.request()
      .input('id', sql.Int, req.user.id).input('full_name', sql.VarChar, full_name || null)
      .input('email', sql.VarChar, email || null).input('nik', sql.VarChar, nik || null)
      .query('UPDATE auth_users SET full_name = @full_name, email = @email, nik = @nik, updated_at = GETDATE() WHERE id = @id');
    const result = await pool.request().input('id', sql.Int, req.user.id)
      .query('SELECT id, username, full_name, email, nik, is_active FROM auth_users WHERE id = @id');
    res.json({ message: 'Profil berhasil diperbarui', user: result.recordset[0] });
  } catch (err) { next(err); }
}

// ── PATCH /api/auth/change-password ──────────────────────────────────────────
async function changePassword(req, res, next) {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) return res.status(400).json({ message: 'Password lama dan baru wajib diisi' });
    if (new_password.length < 6)            return res.status(400).json({ message: 'Password baru minimal 6 karakter' });

    const pool   = await getPool();
    const result = await pool.request().input('id', sql.Int, req.user.id)
      .query('SELECT password FROM auth_users WHERE id = @id');
    const user = result.recordset[0];
    if (!user) return res.status(404).json({ message: 'User tidak ditemukan' });

    if (!await bcrypt.compare(current_password, user.password))
      return res.status(400).json({ message: 'Password lama tidak sesuai' });

    const hash = await bcrypt.hash(new_password, 10);
    await pool.request().input('id', sql.Int, req.user.id).input('password', sql.VarChar, hash)
      .query('UPDATE auth_users SET password = @password, updated_at = GETDATE() WHERE id = @id');

    res.json({ message: 'Password berhasil diubah' });
  } catch (err) { next(err); }
}

module.exports = { login, refresh, logout, me, register, updateProfile, changePassword };
