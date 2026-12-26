const multer = require('multer');

const recibir = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024, files: 1 }
}).single('firma_digital');

module.exports = (req, res, next) => {
    recibir(req, res, error => {
        if (!error) return next();
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ message: 'La firma no debe superar los 2 MB.' });
        }
        return res.status(400).json({ message: 'No se pudo recibir la firma.' });
    });
};
