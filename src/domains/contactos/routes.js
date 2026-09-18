const express = require('express');
const {
    createContacto
} = require('./controller');

const router = express.Router();

router.post(
    '/contacto',
    createContacto
);

module.exports = router;