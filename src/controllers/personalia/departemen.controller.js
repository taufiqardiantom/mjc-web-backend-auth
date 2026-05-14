const { getPool, sql } = require('../../config/database');

async function getAll(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT d.id, d.kode_dept, d.nama_dept, d.jabatan_id,
             j.kode_jabatan, j.nama_jabatan, j.kategori AS kategori_jabatan,
             d.is_active, d.sort_order, d.created_at,
             (SELECT COUNT(*) FROM pers_bagian b WHERE b.dept_id = d.id) AS jumlah_bagian
      FROM pers_departemen d
      LEFT JOIN pers_jabatan j ON d.jabatan_id = j.id
      ORDER BY d.sort_order, d.nama_dept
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
        SELECT d.*, j.nama_jabatan, j.kategori AS kategori_jabatan
        FROM pers_departemen d
        LEFT JOIN pers_jabatan j ON d.jabatan_id = j.id
        WHERE d.id = @id
      `);
    if (!result.recordset[0]) return res.status(404).json({ message: 'Departemen tidak ditemukan' });
    res.json(result.recordset[0]);
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { kode_dept, nama_dept, jabatan_id, sort_order = 0, is_active = 1 } = req.body;
    if (!kode_dept || !nama_dept)
      return res.status(400).json({ message: 'Kode dan nama departemen wajib diisi' });
    const pool = await getPool();
    const result = await pool.request()
      .input('kode',       sql.VarChar(20),  kode_dept.toUpperCase())
      .input('nama',       sql.VarChar(100), nama_dept)
      .input('jabatan_id', sql.Int,          jabatan_id || null)
      .input('sort',       sql.Int,          sort_order)
      .input('aktif',      sql.Bit,          is_active)
      .query(`
        INSERT INTO pers_departemen (kode_dept, nama_dept, jabatan_id, sort_order, is_active)
        OUTPUT INSERTED.*
        VALUES (@kode, @nama, @jabatan_id, @sort, @aktif)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ message: 'Kode departemen sudah digunakan' });
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { kode_dept, nama_dept, jabatan_id, sort_order, is_active } = req.body;
    if (!kode_dept || !nama_dept)
      return res.status(400).json({ message: 'Kode dan nama departemen wajib diisi' });
    const pool = await getPool();
    const result = await pool.request()
      .input('id',         sql.Int,          req.params.id)
      .input('kode',       sql.VarChar(20),  kode_dept.toUpperCase())
      .input('nama',       sql.VarChar(100), nama_dept)
      .input('jabatan_id', sql.Int,          jabatan_id || null)
      .input('sort',       sql.Int,          sort_order ?? 0)
      .input('aktif',      sql.Bit,          is_active ?? 1)
      .query(`
        UPDATE pers_departemen
        SET kode_dept=@kode, nama_dept=@nama, jabatan_id=@jabatan_id,
            sort_order=@sort, is_active=@aktif, updated_at=GETDATE()
        WHERE id=@id
      `);
    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Departemen tidak ditemukan' });
    res.json({ message: 'Departemen berhasil diupdate' });
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ message: 'Kode departemen sudah digunakan' });
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const pool = await getPool();
    const dep = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('SELECT COUNT(*) AS cnt FROM pers_bagian WHERE dept_id = @id');
    if (dep.recordset[0].cnt > 0)
      return res.status(400).json({ message: 'Departemen masih memiliki bagian' });
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM pers_departemen WHERE id = @id');
    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Departemen tidak ditemukan' });
    res.json({ message: 'Departemen berhasil dihapus' });
  } catch (err) { next(err); }
}

module.exports = { getAll, getById, create, update, remove };
