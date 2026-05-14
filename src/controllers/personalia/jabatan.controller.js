const { getPool, sql } = require('../../config/database');

async function getAll(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT j.id, j.kode_jabatan, j.nama_jabatan, j.level_jabatan, j.kategori,
             j.parent_id, p.nama_jabatan AS nama_jabatan_parent,
             j.is_active, j.sort_order, j.created_at,
             (SELECT COUNT(*) FROM pers_jabatan c WHERE c.parent_id = j.id) AS jumlah_bawahan
      FROM pers_jabatan j
      LEFT JOIN pers_jabatan p ON j.parent_id = p.id
      ORDER BY j.level_jabatan, j.sort_order, j.nama_jabatan
    `);
    res.json(result.recordset);
  } catch (err) { next(err); }
}

async function getTree(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request().query(`
      SELECT id, kode_jabatan, nama_jabatan, level_jabatan, kategori, parent_id, is_active, sort_order
      FROM pers_jabatan
      ORDER BY level_jabatan, sort_order, nama_jabatan
    `);
    const flat = result.recordset;
    const map  = {};
    const roots = [];
    flat.forEach(j => { map[j.id] = { ...j, children: [] }; });
    flat.forEach(j => {
      if (j.parent_id && map[j.parent_id]) map[j.parent_id].children.push(map[j.id]);
      else roots.push(map[j.id]);
    });
    res.json(roots);
  } catch (err) { next(err); }
}

async function getById(req, res, next) {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query(`
        SELECT j.*, p.nama_jabatan AS nama_jabatan_parent
        FROM pers_jabatan j
        LEFT JOIN pers_jabatan p ON j.parent_id = p.id
        WHERE j.id = @id
      `);
    if (!result.recordset[0]) return res.status(404).json({ message: 'Jabatan tidak ditemukan' });
    res.json(result.recordset[0]);
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { kode_jabatan, nama_jabatan, level_jabatan, kategori, parent_id, sort_order = 0, is_active = 1 } = req.body;
    if (!kode_jabatan || !nama_jabatan || !kategori)
      return res.status(400).json({ message: 'Kode, nama, dan kategori jabatan wajib diisi' });
    const pool = await getPool();
    const result = await pool.request()
      .input('kode',      sql.VarChar(20),  kode_jabatan.toUpperCase())
      .input('nama',      sql.VarChar(100), nama_jabatan)
      .input('level',     sql.TinyInt,      level_jabatan || 5)
      .input('kategori',  sql.VarChar(30),  kategori)
      .input('parent_id', sql.Int,          parent_id || null)
      .input('sort',      sql.Int,          sort_order)
      .input('aktif',     sql.Bit,          is_active)
      .query(`
        INSERT INTO pers_jabatan (kode_jabatan, nama_jabatan, level_jabatan, kategori, parent_id, sort_order, is_active)
        OUTPUT INSERTED.*
        VALUES (@kode, @nama, @level, @kategori, @parent_id, @sort, @aktif)
      `);
    res.status(201).json(result.recordset[0]);
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ message: 'Kode jabatan sudah digunakan' });
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { kode_jabatan, nama_jabatan, level_jabatan, kategori, parent_id, sort_order, is_active } = req.body;
    if (!kode_jabatan || !nama_jabatan || !kategori)
      return res.status(400).json({ message: 'Kode, nama, dan kategori jabatan wajib diisi' });
    if (parent_id && Number(parent_id) === Number(req.params.id))
      return res.status(400).json({ message: 'Jabatan tidak bisa menjadi atasan dirinya sendiri' });
    const pool = await getPool();
    const result = await pool.request()
      .input('id',        sql.Int,          req.params.id)
      .input('kode',      sql.VarChar(20),  kode_jabatan.toUpperCase())
      .input('nama',      sql.VarChar(100), nama_jabatan)
      .input('level',     sql.TinyInt,      level_jabatan || 5)
      .input('kategori',  sql.VarChar(30),  kategori)
      .input('parent_id', sql.Int,          parent_id || null)
      .input('sort',      sql.Int,          sort_order ?? 0)
      .input('aktif',     sql.Bit,          is_active ?? 1)
      .query(`
        UPDATE pers_jabatan
        SET kode_jabatan=@kode, nama_jabatan=@nama, level_jabatan=@level, kategori=@kategori,
            parent_id=@parent_id, sort_order=@sort, is_active=@aktif, updated_at=GETDATE()
        WHERE id=@id
      `);
    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Jabatan tidak ditemukan' });
    res.json({ message: 'Jabatan berhasil diupdate' });
  } catch (err) {
    if (err.number === 2627) return res.status(409).json({ message: 'Kode jabatan sudah digunakan' });
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const pool = await getPool();
    const dep = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query(`
        SELECT
          (SELECT COUNT(*) FROM pers_jabatan WHERE parent_id = @id)  AS bawahan,
          (SELECT COUNT(*) FROM pers_departemen WHERE jabatan_id = @id) AS dept,
          (SELECT COUNT(*) FROM pers_bagian    WHERE jabatan_id = @id) AS bagian
      `);
    const { bawahan, dept, bagian } = dep.recordset[0];
    if (bawahan > 0) return res.status(400).json({ message: 'Jabatan masih memiliki jabatan bawahan' });
    if (dept > 0)    return res.status(400).json({ message: 'Jabatan masih digunakan di departemen' });
    if (bagian > 0)  return res.status(400).json({ message: 'Jabatan masih digunakan di bagian' });

    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query('DELETE FROM pers_jabatan WHERE id = @id');
    if (result.rowsAffected[0] === 0) return res.status(404).json({ message: 'Jabatan tidak ditemukan' });
    res.json({ message: 'Jabatan berhasil dihapus' });
  } catch (err) { next(err); }
}

module.exports = { getAll, getTree, getById, create, update, remove };
