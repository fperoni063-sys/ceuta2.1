/**
 * Utilidades de descuento para el sistema de cursos
 * Funciones puras para cálculos de descuento y formateo
 */

// =====================================================
// Types
// =====================================================

export interface DiscountConfig {
    precioOriginal: number;
    descuentoPorcentaje: number | null;
    cuposTotales: number | null;
    cuposUsados: number;
    etiqueta: string | null;
    fechaFin?: string | null;
}

export interface DiscountResult {
    precioFinal: number;
    precioOriginal: number;
    tieneDescuento: boolean;
    porcentaje: number;
    ahorro: number;
    cuposDisponibles: number | null;  // null = sin límite o no aplica
    mostrarCupos: boolean;            // true si < 6
    etiqueta: string | null;
    fechaFin: string | null;
    estaExpirado: boolean;
}

// Umbral para mostrar "Últimos X cupos"
const UMBRAL_MOSTRAR_CUPOS = 6;

const URUGUAY_TZ = 'America/Montevideo';

/**
 * Resuelve el instante exacto de vencimiento de una oferta en hora de Uruguay (UTC-3).
 * - Si viene solo fecha ("2026-12-31"), vence a las 23:59:59.999 hora Uruguay de ese día.
 * - Si viene timestamp a medianoche UTC ("2026-12-31T00:00:00+00:00") o a las 23:59:59 UTC
 *   ("2026-12-31T23:59:59+00:00"), lo interpreta como final del día calendario en Uruguay
 *   para no cortar la oferta 3 horas antes (a las 20:59 UY) en servidores Vercel UTC.
 * - Si viene con hora explícita en UTC-3 (ej. "2026-12-31T23:59:59-03:00" o su equivalente
 *   almacenado por Postgres "2027-01-01 02:59:59+00"), respeta ese instante exacto.
 */
function normalizarIsoPostgres(input: string): string {
    let s = input.trim();
    if (s.includes(' ') && !s.includes('T')) {
        s = s.replace(' ', 'T');
    }
    // Postgres suele devolver offsets cortos "+00" o "-03" que new Date() en V8 rechaza sin ":00"
    if (/[+-]\d{2}$/.test(s)) {
        s = `${s}:00`;
    }
    return s;
}

export function resolverFechaFinUY(fechaFin: string): Date {
    const trimmed = fechaFin.trim();
    const soloFecha = /^(\d{4}-\d{2}-\d{2})$/.exec(trimmed);
    if (soloFecha) {
        return new Date(`${soloFecha[1]}T23:59:59.999-03:00`);
    }

    const finDiaUtc = /^(\d{4}-\d{2}-\d{2})[T ](?:00:00:00|23:59:59)(?:\.\d+)?(?:Z|\+00(?::?00)?)$/.exec(trimmed);
    if (finDiaUtc) {
        return new Date(`${finDiaUtc[1]}T23:59:59.999-03:00`);
    }

    const parsed = new Date(normalizarIsoPostgres(trimmed));
    if (!isNaN(parsed.getTime())) {
        return parsed;
    }

    return new Date(NaN);
}

/** Extrae año, mes (1-12), día y día de semana (0-6) sin corrimiento de huso horario. */
function partesDeFechaUruguay(dateStr: string): { year: number; month: number; day: number; weekday: number } | null {
    const trimmed = dateStr.trim();
    const soloFecha = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
    if (soloFecha) {
        const year = Number(soloFecha[1]);
        const month = Number(soloFecha[2]);
        const day = Number(soloFecha[3]);
        const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
        return { year, month, day, weekday: utcDate.getUTCDay() };
    }

    // Si es un timestamp con hora y zona (ej. Postgres "2027-01-01 02:59:59+00"),
    // primero lo normalizamos en hora Uruguay para mostrar siempre "31 de diciembre de 2026".
    const parsed = new Date(normalizarIsoPostgres(trimmed));
    if (isNaN(parsed.getTime())) return null;

    const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: URUGUAY_TZ,
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        weekday: 'short',
    });
    const parts = fmt.formatToParts(parsed);
    const get = (type: string) => parts.find((p) => p.type === type)?.value;
    const year = Number(get('year'));
    const month = Number(get('month'));
    const day = Number(get('day'));
    const wkMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const weekday = wkMap[get('weekday') || 'Sun'] ?? 0;
    return { year, month, day, weekday };
}

// =====================================================
// Main Functions
// =====================================================

/**
 * Calcula el descuento y retorna toda la información necesaria
 * para mostrarlo en la UI
 */
export function calcularDescuento(config: DiscountConfig): DiscountResult {
    const { precioOriginal, descuentoPorcentaje, cuposTotales, cuposUsados, etiqueta, fechaFin } = config;

    // Verificar expiración en hora de Uruguay (UTC-3) para consistencia cliente/servidor
    let estaExpirado = false;
    if (fechaFin) {
        const endDate = resolverFechaFinUY(fechaFin);
        if (!isNaN(endDate.getTime())) {
            estaExpirado = Date.now() > endDate.getTime();
        }
    }

    // Validar que hay un descuento válido configurado
    const tieneDescuentoConfigurado =
        !estaExpirado &&
        descuentoPorcentaje !== null &&
        descuentoPorcentaje > 0 &&
        cuposTotales !== null &&
        cuposTotales > 0;

    // Calcular cupos disponibles
    const cuposDisponibles = cuposTotales !== null
        ? Math.max(0, cuposTotales - cuposUsados)
        : null;

    // El descuento aplica solo si hay cupos disponibles
    const tieneDescuento = tieneDescuentoConfigurado &&
        cuposDisponibles !== null &&
        cuposDisponibles > 0;

    // Calcular precio final
    const porcentajeEfectivo = tieneDescuento ? (descuentoPorcentaje ?? 0) : 0;
    const ahorro = Math.round(precioOriginal * porcentajeEfectivo / 100);
    const precioFinal = tieneDescuento
        ? precioOriginal - ahorro
        : precioOriginal;

    // Determinar si mostrar cupos restantes
    const mostrarCupos = tieneDescuento &&
        cuposDisponibles !== null &&
        cuposDisponibles < UMBRAL_MOSTRAR_CUPOS;

    return {
        precioFinal,
        precioOriginal,
        tieneDescuento,
        porcentaje: porcentajeEfectivo,
        ahorro,
        cuposDisponibles,
        mostrarCupos,
        etiqueta: tieneDescuento ? etiqueta : null,
        fechaFin: tieneDescuento ? (fechaFin || null) : null,
        estaExpirado,
    };
}

// =====================================================
// Códigos de descuento
// =====================================================

/**
 * Los códigos se dictan en una charla y se escriben de oído: "monte 20" tiene
 * que valer igual que MONTE20.
 */
export function normalizarCodigo(codigo: string): string {
    return codigo.replace(/\s+/g, '').toUpperCase();
}

/**
 * Precio final con un código ya validado. Mismo cálculo en el modal y en el
 * backend, para que lo que ve la persona sea lo que queda guardado.
 */
export function aplicarCodigo(precio: number, tipo: string | null, valor: number | null): number {
    if (tipo === 'porcentaje') return Math.round(precio * (1 - Number(valor) / 100));
    if (tipo === 'monto') return Math.max(0, precio - Number(valor));
    return precio;
}

// =====================================================
// Formatting Functions
// =====================================================

/**
 * Formatea un precio en pesos de forma determinista
 * Evita problemas de hidratación (UYU vs $)
 * @param moneda - 'UYU' (default) o 'ARS' para pesos argentinos
 */
export function formatearPrecio(precio: number | null, moneda: 'UYU' | 'ARS' = 'UYU'): string {
    if (precio === null || precio === undefined) return 'Consultar';

    // Usar punto como separador de miles para ambos locales (determinista)
    const formatter = new Intl.NumberFormat('es-UY', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    });

    const prefix = moneda === 'ARS' ? 'AR$ ' : '$ ';
    return `${prefix}${formatter.format(precio)}`;
}

/**
 * Formateo de fechas determinista para evitar errores de hidratación
 */
const MESES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

const DIAS = [
    'domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'
];

export function formatearFechaLarga(dateStr: string | null): string {
    if (!dateStr) return '';

    const partes = partesDeFechaUruguay(dateStr);
    if (!partes) return '';

    const diaSemana = DIAS[partes.weekday];
    const mes = MESES[partes.month - 1];

    return `${diaSemana}, ${partes.day} de ${mes} de ${partes.year}`;
}

export function formatearFechaMedia(dateStr: string | null): string {
    if (!dateStr) return '';

    const partes = partesDeFechaUruguay(dateStr);
    if (!partes) return '';

    const mes = MESES[partes.month - 1];

    return `${partes.day} de ${mes} de ${partes.year}`;
}

/**
 * Calcula el precio por cuota
 */
export function calcularPrecioCuota(precioTotal: number, cantidadCuotas: number): number {
    if (cantidadCuotas <= 1) return precioTotal;
    return Math.ceil(precioTotal / cantidadCuotas);
}

/**
 * Formatea el texto de cuotas
 */
export function formatearCuotas(precioTotal: number, cantidadCuotas: number): string {
    if (cantidadCuotas <= 1) return formatearPrecio(precioTotal);

    const precioCuota = calcularPrecioCuota(precioTotal, cantidadCuotas);
    return `${cantidadCuotas} cuotas de ${formatearPrecio(precioCuota)}`;
}

/**
 * Genera el mensaje de cupos disponibles de forma sutil
 */
export function mensajeCuposDisponibles(cupos: number): string {
    if (cupos === 1) return 'Último cupo disponible';
    if (cupos <= 3) return `Últimos ${cupos} cupos disponibles`;
    return `${cupos} cupos disponibles`;
}

// =====================================================
// Validation Functions
// =====================================================

/**
 * Valida la configuración de descuento para el panel admin
 */
export function validarConfigDescuento(config: {
    porcentaje: number | null;
    cuposTotales: number | null;
    cuposUsados: number;
}): { valido: boolean; errores: string[] } {
    const errores: string[] = [];

    // Porcentaje debe estar entre 1 y 100 (Validación relajada para permitir > 100 si se desea)
    if (config.porcentaje !== null) {
        if (config.porcentaje <= 0) {
            errores.push('El porcentaje de descuento debe ser mayor a 0');
        }
        // Removed cap of 100%
    }

    // Cupos totales debe ser >= 0
    if (config.cuposTotales !== null && config.cuposTotales < 0) {
        errores.push('Los cupos totales no pueden ser negativos');
    }

    // Cupos usados no puede ser mayor a totales
    if (config.cuposTotales !== null && config.cuposUsados > config.cuposTotales) {
        errores.push('Los cupos usados no pueden ser mayores a los totales');
    }

    // Si hay porcentaje, debe haber cupos totales
    if (config.porcentaje !== null && config.porcentaje > 0 && config.cuposTotales === null) {
        errores.push('Debe especificar la cantidad de cupos con descuento');
    }

    return {
        valido: errores.length === 0,
        errores,
    };
}

// =====================================================
// Helper for Course Data
// =====================================================

/**
 * Extrae la configuración de descuento de un objeto curso
 */
export function extraerConfigDescuento(curso: {
    precio: number;
    descuento_porcentaje?: number | null;
    descuento_cupos_totales?: number | null;
    descuento_cupos_usados?: number;
    descuento_etiqueta?: string | null;
    descuento_fecha_fin?: string | null;
}): DiscountConfig {
    return {
        precioOriginal: curso.precio,
        descuentoPorcentaje: curso.descuento_porcentaje ?? null,
        cuposTotales: curso.descuento_cupos_totales ?? null,
        cuposUsados: curso.descuento_cupos_usados ?? 0,
        etiqueta: curso.descuento_etiqueta ?? null,
        fechaFin: curso.descuento_fecha_fin ?? null,
    };
}

/**
 * Extrae la configuración de descuento para modalidad online
 */
export function extraerConfigDescuentoOnline(curso: {
    precio_online?: number | null;
    precio: number;
    descuento_online_porcentaje?: number | null;
    descuento_cupos_totales?: number | null;
    descuento_cupos_usados?: number;
    descuento_online_etiqueta?: string | null;
    descuento_porcentaje?: number | null;
    descuento_etiqueta?: string | null;
    descuento_fecha_fin?: string | null;
}): DiscountConfig {
    const precioBase = curso.precio_online ?? curso.precio;

    // Si hay descuento online específico, usarlo; si no, NO hay descuento
    const porcentaje = curso.descuento_online_porcentaje ?? null;
    const etiqueta = curso.descuento_online_etiqueta ?? null;

    return {
        precioOriginal: precioBase,
        descuentoPorcentaje: porcentaje,
        cuposTotales: curso.descuento_cupos_totales ?? null,
        cuposUsados: curso.descuento_cupos_usados ?? 0,
        etiqueta,
        fechaFin: curso.descuento_fecha_fin ?? null,
    };
}
