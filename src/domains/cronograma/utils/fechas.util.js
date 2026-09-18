const obtenerFechaCalendario = (valor) => {
    if (!valor) {
        return null;
    }

    if (typeof valor === 'string') {
        const coincidencia = valor.match(
            /^(\d{4})-(\d{2})-(\d{2})/
        );

        if (coincidencia) {
            return `${coincidencia[1]}-${coincidencia[2]}-${coincidencia[3]}`;
        }
    }

    const fecha = new Date(valor);

    if (Number.isNaN(fecha.getTime())) {
        return null;
    }

    return fecha
        .toISOString()
        .slice(0, 10);
};

const sumarDiasCalendario = (
    fechaTexto,
    dias
) => {
    if (!fechaTexto) {
        return null;
    }

    const partes = fechaTexto
        .split('-')
        .map(Number);

    if (partes.length !== 3) {
        return null;
    }

    const [
        anio,
        mes,
        dia
    ] = partes;

    const fechaUTC = new Date(
        Date.UTC(
            anio,
            mes - 1,
            dia + dias,
            12,
            0,
            0,
            0
        )
    );

    if (Number.isNaN(fechaUTC.getTime())) {
        return null;
    }

    return fechaUTC
        .toISOString()
        .slice(0, 10);
};

const crearFechaPeru = (
    fechaTexto,
    hora = 0,
    minuto = 0,
    segundo = 0,
    milisegundo = 0
) => {
    if (!fechaTexto) {
        return null;
    }

    const partes = fechaTexto
        .split('-')
        .map(Number);

    if (partes.length !== 3) {
        return null;
    }

    const [
        anio,
        mes,
        dia
    ] = partes;

    const fecha = new Date(
        Date.UTC(
            anio,
            mes - 1,
            dia,
            hora + 5,
            minuto,
            segundo,
            milisegundo
        )
    );

    if (Number.isNaN(fecha.getTime())) {
        return null;
    }

    return fecha;
};

module.exports = {
    obtenerFechaCalendario,
    sumarDiasCalendario,
    crearFechaPeru
};