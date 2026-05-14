const router = require('express').Router();
const auth   = require('../../middleware/auth.middleware');
const ctrl   = require('../../controllers/personalia/jabatan.controller');

router.get('/tree', auth, ctrl.getTree);
router.get('/',     auth, ctrl.getAll);
router.get('/:id',  auth, ctrl.getById);
router.post('/',    auth, ctrl.create);
router.put('/:id',  auth, ctrl.update);
router.delete('/:id', auth, ctrl.remove);

module.exports = router;
