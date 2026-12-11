'use client';

import { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Phone, Monitor, Users2, Gift, ChevronDown } from 'lucide-react';
import { EnrollButton } from '@/components/cursos/EnrollButton';
import { PriceDisplay } from '@/components/cursos/PriceDisplay';
import { formatearFechaLarga, formatearPrecio } from '@/lib/utils/discountUtils';
import { CountdownTimer } from '@/components/ui/CountdownTimer';
import { PaymentTerms } from '@/components/cursos/PaymentTerms';
import { useCourseEnroll } from '@/components/cursos/courseEnrollStore';

/**
 * Sidebar de precio + CTA.
 *
 * La modalidad elegida y el precio resultante ya no viven acá: vienen de
 * CourseEnrollProvider, para que la barra fija del pie no pueda mostrar un
 * precio distinto al de esta tarjeta.
 */
export function CourseSidebarClient() {
    const {
        curso,
        esHibridoConOnline,
        modalidad,
        setModalidad,
        precioActual,
        precioCuota,
        precioFinal,
        descuentoPorcentaje,
        descuentoEtiqueta,
        codigoAplicado,
        moneda,
        precioDeOpcion,
        esOrigenRegalo,
    } = useCourseEnroll();

    const [regaloAbierto, setRegaloAbierto] = useState(false);

    useEffect(() => {
        if (esOrigenRegalo) {
            setRegaloAbierto(true);
        }
    }, [esOrigenRegalo]);

    const whatsappNumber = '59898910715';
    const whatsappMessage = encodeURIComponent(
        `Hola! Estoy interesado/a en el curso "${curso.nombre}". ¿Podrían darme más información?`
    );
    const whatsappLink = `https://wa.me/${whatsappNumber}?text=${whatsappMessage}`;

    const whatsappDeADosLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        `Hola! Queremos anotarnos de a dos al curso "${curso.nombre}" con el 10% menos. ¿Cómo hacemos?`
    )}`;

    const mostrarBeneficiosPagoUnico =
        !curso.es_curso_argentina &&
        curso.cantidad_cuotas === 1 &&
        precioFinal !== null &&
        precioFinal > 0;

    const precioDeADos = mostrarBeneficiosPagoUnico ? Math.round(precioFinal * 0.9) : null;

    const opcionBase =
        'p-2.5 rounded-xl border-2 transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background';

    // max-h + overflow en lg: un elemento `sticky` más alto que la pantalla se pega
    // arriba y deja su parte de abajo permanentemente fuera de vista. Con el tope,
    // si no entra, la tarjeta scrollea por dentro y al CTA siempre se llega.
    return (
        <div className="bg-background rounded-2xl shadow-lg border border-[#DDD3C4] dark:border-white/10 p-5 xl:p-6 sticky top-20 lg:max-h-[calc(100vh_-_6rem)] lg:overflow-y-auto">
            {/* Selector de Modalidad (solo para híbridos con opción online) */}
            {esHibridoConOnline && (
                <div className="mb-4 pb-4 border-b border-[#DDD3C4]/80 dark:border-white/10">
                    <p className="text-xs font-medium uppercase tracking-wide text-[#7E6D5C] dark:text-piedra mb-2">
                        Elegí cómo lo hacés
                    </p>
                    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Modalidad del curso">
                        <button
                            type="button"
                            onClick={() => setModalidad('hibrido')}
                            aria-pressed={modalidad === 'hibrido'}
                            className={`${opcionBase} ${
                                modalidad === 'hibrido'
                                    ? 'border-[#2D6A4F] bg-[#EBF2EC] dark:border-green-700 dark:bg-salvia'
                                    : 'border-[#DDD3C4] dark:border-white/15 hover:border-[#7E6D5C]'
                            }`}
                        >
                            <Users2
                                className={`w-4 h-4 mb-1 ${
                                    modalidad === 'hibrido' ? 'text-[#2D6A4F] dark:text-green-700' : 'text-[#7E6D5C]'
                                }`}
                                aria-hidden="true"
                            />
                            <span
                                className={`block text-sm font-semibold leading-tight ${
                                    modalidad === 'hibrido' ? 'text-[#2D6A4F] dark:text-green-700' : 'text-earth-900'
                                }`}
                            >
                                Completo
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-[#7E6D5C] dark:text-piedra">
                                Zoom + práctica presencial
                            </span>
                            {precioDeOpcion.hibrido !== null && (
                                <span className="block text-sm font-bold text-earth-900 mt-1.5 tabular-nums">
                                    {formatearPrecio(precioDeOpcion.hibrido, moneda)}
                                </span>
                            )}
                        </button>
                        <button
                            type="button"
                            onClick={() => setModalidad('online')}
                            aria-pressed={modalidad === 'online'}
                            className={`${opcionBase} ${
                                modalidad === 'online'
                                    ? 'border-[#2D6A4F] bg-[#EBF2EC] dark:border-green-700 dark:bg-salvia'
                                    : 'border-[#DDD3C4] dark:border-white/15 hover:border-[#7E6D5C]'
                            }`}
                        >
                            <Monitor
                                className={`w-4 h-4 mb-1 ${
                                    modalidad === 'online' ? 'text-[#2D6A4F] dark:text-green-700' : 'text-[#7E6D5C]'
                                }`}
                                aria-hidden="true"
                            />
                            <span
                                className={`block text-sm font-semibold leading-tight ${
                                    modalidad === 'online' ? 'text-[#2D6A4F] dark:text-green-700' : 'text-earth-900'
                                }`}
                            >
                                100% Virtual
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-snug text-[#7E6D5C] dark:text-piedra">
                                En vivo + grabaciones · todo el país
                            </span>
                            {precioDeOpcion.online !== null && (
                                <span className="block text-sm font-bold text-earth-900 mt-1.5 tabular-nums">
                                    {formatearPrecio(precioDeOpcion.online, moneda)}
                                </span>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* Price */}
            <div className="text-center mb-4 pb-4 border-b border-[#DDD3C4]/80 dark:border-white/10">
                {codigoAplicado && precioActual ? (
                    // Viene con el código en el enlace: ve el precio que va a pagar.
                    <div className="flex flex-col items-center text-center">
                        <span className="text-[#7E6D5C] dark:text-piedra line-through text-sm tabular-nums">
                            {formatearPrecio(precioActual, moneda)}
                        </span>
                        <span className="font-heading font-bold text-3xl text-[#2D6A4F] dark:text-green-700 tabular-nums">
                            {formatearPrecio(precioFinal, moneda)}
                        </span>
                        <span className="text-xs text-[#2D6A4F] dark:text-green-700 font-semibold mt-1">
                            Con tu código {codigoAplicado}
                        </span>
                    </div>
                ) : precioActual ? (
                    <PriceDisplay
                        precioOriginal={precioActual}
                        cantidadCuotas={curso.cantidad_cuotas}
                        descuentoPorcentaje={descuentoPorcentaje}
                        descuentoCuposTotales={curso.descuento_cupos_totales}
                        descuentoCuposUsados={curso.descuento_cupos_usados}
                        descuentoEtiqueta={descuentoEtiqueta}
                        descuentoFechaFin={curso.descuento_fecha_fin}
                        variant="sidebar"
                        moneda={moneda}
                    />
                ) : (
                    <p className="font-heading text-4xl font-bold text-[#2D6A4F] dark:text-green-700">Consultar</p>
                )}

                {/* Beneficios pago único UY: 10% menos de a dos + Tarjeta de regalo */}
                {mostrarBeneficiosPagoUnico && precioDeADos !== null && (
                    <div className="mt-3.5 space-y-2 text-left">
                        <div className="rounded-xl bg-[#F2EAE0] dark:bg-arena border border-[#DDD3C4] dark:border-filete px-3 py-2">
                            <p className="text-xs leading-snug text-earth-900">
                                Viniendo de a dos: <strong className="font-semibold">10% menos c/u</strong>{' '}
                                (
                                <span className="font-semibold text-[#2D6A4F] dark:text-green-700 tabular-nums">
                                    {formatearPrecio(precioDeADos, moneda)}
                                </span>{' '}
                                por persona)
                            </p>
                            <a
                                href={whatsappDeADosLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D6A4F] dark:text-green-700 hover:underline"
                            >
                                Coordinar inscripción de a dos por WhatsApp
                            </a>
                        </div>

                        <details
                            open={regaloAbierto}
                            onToggle={(e) => setRegaloAbierto(e.currentTarget.open)}
                            className="group/regalo rounded-xl bg-[#FAF6F1] dark:bg-arena/70 border border-[#DDD3C4] dark:border-filete"
                        >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-earth-900 select-none [&::-webkit-details-marker]:hidden">
                                <span className="flex items-center gap-2 min-w-0">
                                    <Gift
                                        className="w-4 h-4 text-[#C75B39] dark:text-terracota flex-shrink-0"
                                        aria-hidden="true"
                                    />
                                    <span className="leading-snug">
                                        ¿Es para regalar? Tarjeta de regalo personalizada
                                    </span>
                                </span>
                                <span className="flex items-center gap-1.5 flex-shrink-0">
                                    {esOrigenRegalo && (
                                        <span className="rounded-full bg-[#C75B39]/15 px-2 py-0.5 text-[10px] font-semibold text-[#C75B39] dark:bg-terracota/20 dark:text-terracota whitespace-nowrap">
                                            Modo regalo
                                        </span>
                                    )}
                                    <ChevronDown
                                        className="w-3.5 h-3.5 text-[#7E6D5C] transition-transform group-open/regalo:rotate-180"
                                        aria-hidden="true"
                                    />
                                </span>
                            </summary>
                            <div className="border-t border-[#DDD3C4]/70 dark:border-filete px-3 py-2.5 text-xs leading-relaxed text-foreground/80 space-y-1.5">
                                <p>
                                    Reservás con tus datos para cuidar la sorpresa, subís el comprobante y nos pasás el nombre por WhatsApp.
                                </p>
                                <p>
                                    Te enviamos la tarjeta personalizada lista para imprimir o mandar.
                                </p>
                                <p>
                                    Si no le calzan las fechas, puede pasarse a 100% virtual o cambiar de curso sin problema.
                                </p>
                            </div>
                        </details>
                    </div>
                )}
            </div>

            {/* CTA Buttons — van pegados al precio para que en un portátil de
                1280x720 / 1366x768 el botón entre en el primer golpe de vista. */}
            <div className="space-y-2.5">
                <CountdownTimer
                    targetDate={curso.descuento_fecha_fin}
                    variant="subtle"
                    label={descuentoPorcentaje ? 'Tiempo restante del descuento:' : 'Tu código de descuento vence en:'}
                    className="mb-1 border-[#DDD3C4] bg-[#FAF6F1] dark:border-filete dark:bg-arena"
                />

                <EnrollButton />

                <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center rounded-md border border-[#DDD3C4] dark:border-filete bg-background px-6 text-sm font-medium text-earth-900 transition-colors hover:border-[#7E6D5C] hover:bg-[#FAF6F1] dark:hover:bg-arena focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                    <Phone className="w-4 h-4 mr-2 text-[#2D6A4F] dark:text-green-700" aria-hidden="true" />
                    Consultar por WhatsApp
                </a>
            </div>

            {/* Quick Info */}
            <div className="space-y-3.5 mt-5 pt-4 border-t border-[#DDD3C4]/70 dark:border-white/10">
                {curso.duracion && (
                    <div className="flex items-center gap-3 text-foreground">
                        <Clock className="w-5 h-5 text-[#2D6A4F] dark:text-green-700 flex-shrink-0" aria-hidden="true" />
                        <div>
                            <p className="text-xs text-[#7E6D5C] dark:text-piedra">Duración</p>
                            <p className="text-sm font-medium">{curso.duracion}</p>
                        </div>
                    </div>
                )}
                {(curso.lugar || curso.lugar_a_confirmar) && (
                    <div className="flex items-center gap-3 text-foreground">
                        <MapPin className="w-5 h-5 text-[#2D6A4F] dark:text-green-700 flex-shrink-0" aria-hidden="true" />
                        <div>
                            <p className="text-xs text-[#7E6D5C] dark:text-piedra">Lugar</p>
                            <p className="text-sm font-medium">
                                {curso.lugar_a_confirmar
                                    ? curso.departamento_probable
                                        ? `${curso.departamento_probable} (dirección a confirmar)`
                                        : 'A definir'
                                    : curso.lugar}
                            </p>
                        </div>
                    </div>
                )}
                <div className="flex items-center gap-3 text-foreground">
                    <Calendar className="w-5 h-5 text-[#2D6A4F] dark:text-green-700 flex-shrink-0" aria-hidden="true" />
                    <div>
                        <p className="text-xs text-[#7E6D5C] dark:text-piedra">Inicio</p>
                        <p className="text-sm font-medium">
                            {curso.fecha_a_confirmar
                                ? 'Fecha a confirmar'
                                : formatearFechaLarga(curso.fecha_inicio) || 'Consultar'}
                        </p>
                    </div>
                </div>
            </div>

            {/* Va DEBAJO del botón a propósito para que nunca corte el CTA sticky */}
            <PaymentTerms
                cantidadCuotas={curso.cantidad_cuotas}
                precioCuota={precioCuota ?? precioFinal}
                moneda={moneda}
                variant="full"
                className="mt-5"
            />
        </div>
    );
}
