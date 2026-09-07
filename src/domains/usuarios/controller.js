const {
    getPrimeraVez: getPrimeraVezService
} = require('./services/getPrimeraVez.service');


//PRIMER ACCESO
const getPrimeraVez = async (req, res) => {
    const { id_usuario } = req.params;

    try {
        const result = await getPrimeraVezService(id_usuario);

        return res.status(200).json(result);
    } catch (error) {
        console.error('Error al verificar primera vez:', error);

        return res.status(error.statusCode || 500).json({
            message: error.message
        });
    }
};

module.exports = {
    getPrimeraVez
};