const { getPool, sql } = require('../../config/database');

async function getAll(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT b.id, b.kode_bagian, b.nama_bagian,
             b.dept_id, d.kode_dept, d.nama_dept,
             b.jabatan_id, j.kode_jabatan, j.nama_jabatan, j.kategori AS kategori_jabatan,
             b.is_active, b.sort_order, b.created_at
      FROM pers_bagian b
      LEFT JOIN pers_departemen d ON b.dept_id    = d.id
      LEFT JOIN pers_jabatan    j ON b.jabatan_id = j.id
      ORDER BY d.sort_order, d.nama_dept, b.sort_order, b.nama_bagian
    `);
    res.json(result.recordset);
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query(`
        SELECT b.*, d.kode_dept, d.nama_dept, j.nama_jabatan, j.kategori AS kategori_jabatan
        FROM pers_bagian b
        LEFT JOIN pers_departemen d ON b.dept_id    = d.id
        LEFT JOIN pers_jabatan    j ON b.jabatan_id = j.id
        WHERE b.id = @id
      `);
    if (!result.recordset[0]) return res.status(404).json({ message: 'Bagian tidak ditemukan' });
    res.json(result.recordset[0]);
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { kode_bagian, nama_bagian, dept_id, jabatan_id, sort_order = 0, is_active = 1 } = req.body;
    if (!kode_bagian || !nama_bagian)
      return res.status(400).json({ message: 'Kode dan nama bagian wajib diisi' });
    const pool = await getPool();
    const result = await pool.request()
      .input('kode',       sql.VarChar(20),  kode_bagian.toUpperCase())
      .input('nama',       sql.VarChar(100), nama_bagian)
      .input('dept_id',    sql.Int,          dept_id    || null)
      .input('jabatan_id', sql.Int,          jabatan_id || null)
      .input('sort',       sql.Int,          sort_order)
      .input('aktif',      sql.Bit,          is_active)
      .query(`
        INSERT INTO pers_bagian (kode_bagian, nama_bagian, dept_id, jabatan_id, sort_order, is_active)
        OUTPUT INSERTED.*
        VALUES (@kode, @nama, @dept_id, @jabatan_id, @sort, @aktif)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ message: 'Kode bagian sudah digunakan' });
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { kode_bagian, nama_bagian, dept_id, jabatan_id, sort_order, is_active } = req.body;
    if (!kode_bagian || !nama_bagian)
      return res.status(400).json({ message: 'Kode dan nama bagian wajib diisi' });
    const pool = await getPool();
    const result = await pool.request()
      .input('id',         sql.Int,          req.params.id)
      .input('kode',       sql.VarChar(20),  kode_bagian.toUpperCase())
      .input('nama',       sql.VarChar(100), nama_bagian)
      .input('dept_id',    sql.Int,          dept_id    || null)
      .input('jabatan_id', sql.Int,          jabatan_id || null)
      .input('sort',       sql.Int,          sort_order ?? 0)
      .input('aktif',      sql.Bit,          is_active ?? 1)
      .query(`
        UPDATE pers_bagian
        SET kode_bagian=@kode, nama_bagian=@nama, dept_id=@dept_id, jabatan_id=@jabatan_id,
            sort_order=@sort, is_active=@aktif, updated_at=GETDATE()
        WHERE id=@id
      `);
    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Bagian tidak ditemukan' });
    res.json({ message: 'Bagian berhasil diupdate' });
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ message: 'Kode bagian sudah digunakan' });
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM pers_bagian WHERE id = @id');
    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Bagian tidak ditemukan' });
    res.json({ message: 'Bagian berhasil dihapus' });
  } catch (err) { next(err); }
}

module.exports = { getAll, getById, create, update, remove };
