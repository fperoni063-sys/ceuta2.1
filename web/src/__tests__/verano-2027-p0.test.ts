import {
    calcularDescuento,
    extraerConfigDescuento,
    extraerConfigDescuentoOnline,
    formatearFechaLarga,
    formatearFechaMedia,
    resolverFechaFinUY,
} from '@/lib/utils/discountUtils';
import { calculateFrozenPrice } from '@/lib/utils/priceLogic';

describe('Verano 2027 — Precios 20% hasta 31/12 sin código y timezone Uruguay', () => {
    it('formatea 2026-12-31T23:59:59-03:00 y su equivalente Postgres UTC como 31 de diciembre de 2026', () => {
        expect(formatearFechaMedia('2026-12-31T23:59:59-03:00')).toBe('31 de diciembre de 2026');
        expect(formatearFechaMedia('2027-01-01 02:59:59+00')).toBe('31 de diciembre de 2026');
        expect(formatearFechaMedia('2027-01-01T02:59:59+00:00')).toBe('31 de diciembre de 2026');
        expect(formatearFechaMedia('2027-02-04')).toBe('4 de febrero de 2027');
        expect(formatearFechaLarga('2027-02-04')).toBe('jueves, 4 de febrero de 2027');
    });

    it('expira exactamente a las 23:59:59 hora Uruguay del 31/12/2026', () => {
        const fin = resolverFechaFinUY('2026-12-31T23:59:59-03:00');
        expect(fin.toISOString()).toBe('2027-01-01T02:59:59.000Z');

        const finSoloFecha = resolverFechaFinUY('2026-12-31');
        expect(finSoloFecha.toISOString()).toBe('2027-01-01T02:59:59.999Z');

        const finUtc = resolverFechaFinUY('2026-12-31T23:59:59+00:00');
        expect(finUtc.toISOString()).toBe('2027-01-01T02:59:59.999Z');
    });

    it('calcula 20% OFF exacto en completo y solo online para Biopiscinas y Botiquín', () => {
        const futuro = new Date(Date.now() + 7 * 86400000).toISOString();
        const biopiscinas = {
            precio: 4000,
            precio_online: 3500,
            descuento_porcentaje: 20,
            descuento_online_porcentaje: 20,
            descuento_cupos_totales: 100,
            descuento_cupos_usados: 0,
            descuento_etiqueta: '20% OFF Inscripción anticipada',
            descuento_online_etiqueta: '20% OFF Inscripción anticipada',
            descuento_fecha_fin: futuro,
        };
        expect(calcularDescuento(extraerConfigDescuento(biopiscinas))).toMatchObject({
            tieneDescuento: true,
            precioFinal: 3200,
            ahorro: 800,
        });
        expect(calcularDescuento(extraerConfigDescuentoOnline(biopiscinas))).toMatchObject({
            tieneDescuento: true,
            precioFinal: 2800,
            ahorro: 700,
        });

        const botiquin = { ...biopiscinas, precio: 4500 };
        expect(calcularDescuento(extraerConfigDescuento(botiquin))).toMatchObject({
            tieneDescuento: true,
            precioFinal: 3600,
            ahorro: 900,
        });
        expect(calcularDescuento(extraerConfigDescuentoOnline(botiquin))).toMatchObject({
            tieneDescuento: true,
            precioFinal: 2800,
            ahorro: 700,
        });
    });

    it('en Mi Inscripción, alumno Solo Online ve originalPrice = 3500 e isOnline = true', () => {
        const botiquin = {
            precio: 4500,
            precio_online: 3500,
            modalidad: 'hibrido',
        };
        expect(
            calculateFrozenPrice(botiquin, {
                fecha_inscripcion: '2026-12-11T18:00:00Z',
                precio_pagado: 2800,
                modalidad_seleccionada: 'online',
            })
        ).toMatchObject({
            finalPrice: 2800,
            originalPrice: 3500,
            hasDiscount: true,
            isOnline: true,
        });
    });
});
