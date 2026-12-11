import { Sprout, Calendar, Clock, Monitor } from 'lucide-react';
import { CourseVideo } from '@/components/cursos/CourseVideo';
import { formatearFechaMedia } from '@/lib/utils/discountUtils';
import { etiquetaModalidad } from '@/lib/utils/courseLabels';

/**
 * Lo primero que se lee: qué es el curso y si es para vos.
 *
 * Por qué existe: en celular la tarjeta de precio venía inmediatamente después
 * del título, así que a alguien que llegaba de un anuncio se le cotizaba antes
 * de contarle qué se llevaba. El `transformacion_hook` —el mejor texto que tiene
 * el sitio— quedaba a ~1.000px, debajo del precio y del botón.
 *
 * El orden es promesa -> tira clave -> "¿es para mí?" -> precio. El precio no se
 * esconde: pasa de la primera a la segunda pantalla, que es donde puede compararse
 * contra algo. "¿Qué vas a lograr?" queda abajo a propósito: es el detalle que
 * justifica el precio una vez que la persona ya decidió que le interesa.
 */
export function CourseIntro({
    videoUrl,
    hook,
    publicoObjetivo,
    fechaInicio,
    fechaAConfirmar,
    duracion,
    esHibridoConOnline,
    modalidad,
}: {
    videoUrl?: string | null;
    hook?: string | null;
    publicoObjetivo?: string[] | null;
    fechaInicio?: string | null;
    fechaAConfirmar?: boolean;
    duracion?: string | null;
    esHibridoConOnline?: boolean;
    modalidad?: string | null;
}) {
    const tienePublico = Array.isArray(publicoObjetivo) && publicoObjetivo.length > 0;

    const textoInicio = fechaAConfirmar
        ? 'A confirmar'
        : fechaInicio
            ? formatearFechaMedia(fechaInicio)
            : null;
    const textoModalidad = esHibridoConOnline
        ? 'Completo o 100% virtual'
        : etiquetaModalidad(modalidad);

    const datosClave = [
        textoInicio ? { label: 'Inicio', value: textoInicio, Icon: Calendar } : null,
        duracion ? { label: 'Duración', value: duracion, Icon: Clock } : null,
        textoModalidad ? { label: 'Modalidad', value: textoModalidad, Icon: Monitor } : null,
    ].filter((d): d is { label: string; value: string; Icon: typeof Calendar } => Boolean(d));

    // Sin nada que decir no dejamos una fila vacía en la grilla.
    if (!videoUrl && !hook && !tienePublico && datosClave.length === 0) return null;

    const colsClass =
        datosClave.length === 3
            ? 'grid-cols-3'
            : datosClave.length === 2
                ? 'grid-cols-2'
                : 'grid-cols-1';

    return (
        <div className="space-y-6">
            {videoUrl && (
                <section>
                    <CourseVideo videoUrl={videoUrl} />
                </section>
            )}

            {hook && (
                <p className="text-lg leading-relaxed text-earth-900 sm:text-xl">
                    {hook}
                </p>
            )}

            {datosClave.length > 0 && (
                <dl
                    className={`grid ${colsClass} divide-x divide-[#DDD3C4] dark:divide-filete border-y border-[#DDD3C4] dark:border-filete bg-[#FAF6F1]/75 dark:bg-arena/60 rounded-xl`}
                >
                    {datosClave.map(({ label, value, Icon }) => (
                        <div key={label} className="px-3 py-3 sm:px-4 sm:py-3.5 min-w-0">
                            <dt className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7E6D5C] dark:text-piedra">
                                <Icon className="w-3.5 h-3.5 text-[#2D6A4F] dark:text-green-700 flex-shrink-0" aria-hidden="true" />
                                <span className="truncate">{label}</span>
                            </dt>
                            <dd className="mt-1 text-xs sm:text-sm font-semibold text-earth-900 leading-snug">
                                {value}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}

            {tienePublico && (
                <section>
                    <h2 className="font-heading text-xl font-bold text-earth-900 mb-3 sm:text-2xl">
                        ¿Para quién es este curso?
                    </h2>
                    <ul className="space-y-2.5">
                        {publicoObjetivo!.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-3">
                                <Sprout
                                    className="w-5 h-5 text-[#2D6A4F] dark:text-green-700 mt-1 flex-shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="text-base text-foreground/80 sm:text-lg leading-relaxed">{item}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}
