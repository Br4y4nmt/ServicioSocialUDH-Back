const express = require('express');

const {
    getPrimeraVez
} = require('./controller');

const router = express.Router();

router.get('/:id_usuario/primera-vez', getPrimeraVez);

module.exports = router;