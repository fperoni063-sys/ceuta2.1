import { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { Container } from '@/components/layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, MapPin, User, Phone, BookOpen, Award, Users, CheckCircle, Quote } from 'lucide-react';
import { FAQSection } from '@/components/cursos/FAQSection';
import { ProgramaSection } from '@/components/cursos/ProgramaSection';
import { FAQ, ProgramaClase } from '@/types/db';
import { PriceDisplay, DiscountBadge } from '@/components/cursos/PriceDisplay';
import { CourseSidebarClient } from '@/components/cursos/CourseSidebarClient';
import { CourseEnrollProvider, CourseEnrollData } from '@/components/cursos/CourseEnrollContext';
import { InlineEnrollCta } from '@/components/cursos/InlineEnrollCta';
import { CourseTracker } from '@/components/analytics/CourseTracker';
import { ImageCarousel } from '@/components/cursos/ImageCarousel';
import { CourseVideo } from '@/components/cursos/CourseVideo';
import { CourseIntro } from '@/components/cursos/CourseIntro';
import { etiquetasDeCurso, etiquetaCategoria, etiquetaModalidad } from '@/lib/utils/courseLabels';
import { calcularDescuento, formatearFechaMedia } from '@/lib/utils/discountUtils';

interface Docente {
    nombre: string;
    descripcion: string | null;
    foto_url: string | null;
}

interface CourseFullData {
    id: number;
    nombre: string;
    slug: string;
    descripcion: string | null;
    // contenido: string | null; -- ELIMINADO: ahora se usa programa_clases
    precio: number | null;
    fecha_inicio: string | null;
    duracion: string | null;
    modalidad: string | null;
    lugar: string | null;
    nivel: string | null;
    niveles: string[] | null;
    categoria: string | null;
    imagen_portada: string | null;
    imagen_hero: string | null;
    galeria: string[] | null;
    video_url: string | null;
    docentes: Docente | null; // Joined relation
    dia_teorico: string | null;
    horario_teorico: string | null;
    dia_practico: string | null;
    horario_practico: string | null;
    transformacion_hook: string | null;
    publico_objetivo: string[] | null;
    que_vas_a_lograr: string[] | null;
    testimonios: { id: number; nombre: string; texto: string; foto_url: string | null }[] | null;
    certificacion: string | null;
    link_mercado_pago: string | null;

    // New fields
    fecha_a_confirmar: boolean;
    lugar_a_confirmar: boolean;
    departamento_probable: string | null;
    es_inscripcion_anticipada: boolean;
    cantidad_cuotas: number;
    teoricas_presenciales: boolean;
    permite_online: boolean;
    precio_online: number | null;

    // Discount fields
    descuento_porcentaje: number | null;
    descuento_cupos_totales: number | null;
    descuento_cupos_usados: number;
    descuento_etiqueta: string | null;
    descuento_fecha_fin: string | null;
    descuento_online_porcentaje: number | null;
    descuento_online_etiqueta: string | null;

    // dLocal Go
    dlocal_habilitado: boolean;

    // Argentina
    es_curso_argentina: boolean;
}

interface PageProps {
    params: Promise<{ slug: string }>;
}

async function getCourse(slug: string): Promise<CourseFullData | null> {
    const supabase = await createClient();

    // First try to find by slug
    let { data, error } = await supabase
        .from('cursos')
        .select(`
            *,
            docentes:docente_id (
                nombre,
                descripcion,
                foto_url
            ),
            testimonios:testimonios_cursos (
                id,
                nombre,
                texto,
                foto_url
            )
        `)
        .eq('slug', slug)
        .eq('activo', true)
        .single();

    // If not found by slug, try by id (for backwards compatibility)
    if (error || !data) {
        const numericId = parseInt(slug, 10);
        if (!isNaN(numericId)) {
            const result = await supabase
                .from('cursos')
                .select(`
                    *,
                    docentes:docente_id (
                        nombre,
                        descripcion,
                        foto_url
                    ),
                    testimonios:testimonios_cursos (
                        id,
                        nombre,
                        texto,
                        foto_url
                    )
                `)
                .eq('id', numericId)
                .eq('activo', true)
                .single();
            data = result.data;
            error = result.error;
        }
    }

    if (error || !data) {
        return null;
    }

    return data;
}

interface RelatedCourse {
    id: number;
    nombre: string;
    slug: string | null;
    imagen_portada: string | null;
    precio: number | null;
    categoria: string | null;

    // Discount fields
    cantidad_cuotas: number;
    descuento_porcentaje: number | null;
    descuento_cupos_totales: number | null;
    descuento_cupos_usados: number;
    descuento_etiqueta: string | null;
    descuento_fecha_fin: string | null;
}

async function getRelatedCourses(categoria: string | null, excludeId: number): Promise<RelatedCourse[]> {
    if (!categoria) return [];

    const supabase = await createClient();

    const { data } = await supabase
        .from('cursos')
        .select(`
            id, 
            nombre, 
            slug, 
            imagen_portada, 
            precio, 
            categoria,
            cantidad_cuotas,
            descuento_porcentaje,
            descuento_cupos_totales,
            descuento_cupos_usados,
            descuento_etiqueta,
            descuento_fecha_fin
        `)
        .eq('activo', true)
        .ilike('categoria', `%${categoria}%`)
        .neq('id', excludeId)
        .limit(3);

    return data || [];
}

async function getFAQs(cursoId: number): Promise<FAQ[]> {
    const supabase = await createClient();

    // Obtener FAQs del curso específico + FAQs globales
    const { data, error } = await supabase
        .from('faqs_cursos')
        .select('*')
        .eq('activo', true)
        .or(`curso_id.eq.${cursoId},curso_id.is.null`)
        .order('orden', { ascending: true });

    if (error) {
        console.error('Error fetching FAQs:', error);
        return [];
    }

    return data || [];
}

async function getPrograma(cursoId: number): Promise<ProgramaClase[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('programa_clases')
        .select('*')
        .eq('curso_id', cursoId)
        .eq('activo', true)
        .order('orden', { ascending: true });

    if (error) {
        console.error('Error fetching programa:', error);
        return [];
    }

    return data || [];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const curso = await getCourse(slug);

    if (!curso) {
        return {
            title: 'Curso no encontrado | CEUTA Uruguay',
        };
    }

    return {
        title: `${curso.nombre} | Cursos CEUTA Uruguay`,
        description: curso.transformacion_hook || curso.descripcion || `Aprende ${curso.nombre} con CEUTA Uruguay. ${curso.duracion || ''} ${etiquetaModalidad(curso.modalidad) || ''}`,
        // `categoria` viene 'ninguno' en 7 de 9 cursos: sin traducir, las keywords
        // de la página arrancaban con la palabra "ninguno".
        keywords: [
            etiquetaCategoria(curso.categoria) || 'permacultura',
            curso.nombre,
            'curso uruguay',
            curso.lugar || 'montevideo',
        ].join(', '),
        openGraph: {
            title: curso.nombre,
            description: curso.transformacion_hook || curso.descripcion || 'Formación en CEUTA Uruguay',
            images: curso.imagen_portada ? [curso.imagen_portada] : [],
            type: 'website',
        },
    };
}

function formatDate(dateStr: string | null): string {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('T')[0].split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('es-UY', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

function formatPrice(price: number | null): string {
    if (!price) return 'Consultar';
    return new Intl.NumberFormat('es-UY', {
        style: 'currency',
        currency: 'UYU',
        minimumFractionDigits: 0,
    }).format(price);
}

function CourseHeader({ curso }: { curso: CourseFullData }) {
    // Priority: imagen_hero > imagen_portada > elegant fallback
    const heroImage = curso.imagen_hero || curso.imagen_portada;
    const esHibridoConOnline = curso.modalidad === 'hibrido' && curso.permite_online === true;

    const descuentoHero = curso.precio
        ? calcularDescuento({
            precioOriginal: curso.precio,
            descuentoPorcentaje: curso.descuento_porcentaje,
            cuposTotales: curso.descuento_cupos_totales,
            cuposUsados: curso.descuento_cupos_usados ?? 0,
            etiqueta: curso.descuento_etiqueta,
            fechaFin: curso.descuento_fecha_fin,
        })
        : null;

    const fechaDescuentoHero = descuentoHero?.fechaFin
        ? formatearFechaMedia(descuentoHero.fechaFin)
        : '';
    const esAnticipada = Boolean(
        curso.es_inscripcion_anticipada ||
        (descuentoHero?.etiqueta && /anticipad/i.test(descuentoHero.etiqueta))
    );
    const etiquetaDescuentoHero = descuentoHero?.tieneDescuento
        ? `${descuentoHero.porcentaje}% ${esAnticipada ? 'anticipada' : 'OFF'}${fechaDescuentoHero ? ` · hasta ${fechaDescuentoHero}` : ''}`
        : null;

    const inicioHero = curso.fecha_a_confirmar
        ? 'Inicio a confirmar'
        : curso.fecha_inicio
            ? `Inicia ${formatearFechaMedia(curso.fecha_inicio)}`
            : null;
    const modalidadHero = esHibridoConOnline
        ? 'Completo o 100% virtual'
        : etiquetaModalidad(curso.modalidad);
    const metaHero = [inicioHero, modalidadHero].filter((item): item is string => Boolean(item));

    const etiquetas = etiquetasDeCurso(curso);
    const variantes = ['default', 'secondary', 'accent'] as const;

    return (
        <div className="relative">
            {/* Hero editorial: marco max-w-[1440px] sobre blur desde xl para evitar
                estiramiento en laptops 1280-1440px, y scrim cálido Nogal siempre visible. */}
            <div className="relative min-h-[260px] h-[270px] sm:h-[310px] lg:h-[370px] xl:h-[410px] w-full overflow-hidden xl:bg-[#1e140b]">
                {heroImage ? (
                    <>
                        <div className="absolute inset-0 hidden xl:block" aria-hidden="true">
                            <Image
                                src={heroImage}
                                alt=""
                                fill
                                sizes="640px"
                                className="object-cover blur-2xl scale-110 opacity-65 saturate-125"
                            />
                        </div>
                        <div className="absolute inset-0 xl:left-1/2 xl:right-auto xl:w-full xl:max-w-[1440px] xl:-translate-x-1/2 xl:[mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)]">
                            <Image
                                src={heroImage}
                                alt={curso.nombre}
                                fill
                                sizes="(min-width: 1280px) 1440px, 100vw"
                                className="object-cover object-[50%_45%]"
                                priority
                            />
                        </div>
                        <div
                            className="absolute inset-0 bg-gradient-to-t from-[#1e140b]/88 via-[#1e140b]/40 to-black/20"
                            aria-hidden="true"
                        />
                    </>
                ) : (
                    /* Elegant fallback - earth tones with side margins */
                    <div className="w-full h-full relative bg-[#2a1d11]">
                        {/* Side bars for letterbox effect */}
                        <div className="absolute inset-y-0 left-0 w-[10%] bg-[#1e140b]/60" />
                        <div className="absolute inset-y-0 right-0 w-[10%] bg-[#1e140b]/60" />
                        {/* Subtle texture and branding */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-white/5 font-heading text-[8rem] md:text-[12rem] tracking-[0.3em] select-none">
                                CEUTA
                            </span>
                        </div>
                        <div
                            className="absolute inset-0 bg-gradient-to-t from-[#1e140b]/88 via-[#1e140b]/40 to-black/20"
                            aria-hidden="true"
                        />
                    </div>
                )}

                {/* Title Container - dentro de la imagen con contraste AA sobre scrim Nogal */}
                <div className="absolute bottom-0 left-0 right-0 p-4 pb-5 md:p-6 md:pb-7">
                    <Container>
                        {(etiquetas.length > 0 || etiquetaDescuentoHero || curso.es_inscripcion_anticipada) && (
                            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2.5">
                                {etiquetas.map((e, i) => (
                                    <Badge key={e} variant={variantes[i % variantes.length]}>{e}</Badge>
                                ))}
                                {etiquetaDescuentoHero ? (
                                    <span className="inline-flex items-center rounded-full bg-[#C75B39] px-2.5 py-0.5 text-xs font-semibold text-[#FAF6F1] shadow-sm">
                                        {etiquetaDescuentoHero}
                                    </span>
                                ) : curso.es_inscripcion_anticipada ? (
                                    <span className="inline-flex items-center rounded-full bg-[#F2EAE0]/95 border border-[#DDD3C4] px-2.5 py-0.5 text-xs font-semibold text-[#3D2914] shadow-sm">
                                        Inscripciones anticipadas
                                    </span>
                                ) : null}
                            </div>
                        )}
                        <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-[#FAF6F1] leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]">
                            {curso.nombre}
                        </h1>
                        {metaHero.length > 0 && (
                            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm font-medium text-[#FAF6F1]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
                                {metaHero.map((item, idx) => (
                                    <span key={item} className="inline-flex items-center gap-2">
                                        {idx > 0 && <span aria-hidden="true" className="text-[#FAF6F1]/50">·</span>}
                                        <span>{item}</span>
                                    </span>
                                ))}
                            </p>
                        )}
                    </Container>
                </div>
            </div>
        </div>
    );
}

/**
 * Aplana el curso al subconjunto que necesita la inscripción.
 * Este objeto alimenta el provider, y de ahí lo leen la sidebar, la barra fija
 * del pie y los CTA del contenido: una sola fuente, un solo precio.
 */
function toEnrollData(curso: CourseFullData): CourseEnrollData {
    return {
        id: curso.id,
        nombre: curso.nombre,
        precio: curso.precio,
        cantidad_cuotas: curso.cantidad_cuotas,
        duracion: curso.duracion,
        lugar: curso.lugar,
        lugar_a_confirmar: curso.lugar_a_confirmar,
        departamento_probable: curso.departamento_probable,
        fecha_inicio: curso.fecha_inicio,
        fecha_a_confirmar: curso.fecha_a_confirmar,
        link_mercado_pago: curso.link_mercado_pago,
        modalidad: curso.modalidad,
        permite_online: curso.permite_online,
        precio_online: curso.precio_online,
        // Discount fields
        descuento_porcentaje: curso.descuento_porcentaje,
        descuento_cupos_totales: curso.descuento_cupos_totales,
        descuento_cupos_usados: curso.descuento_cupos_usados ?? 0,
        descuento_etiqueta: curso.descuento_etiqueta,
        descuento_online_porcentaje: curso.descuento_online_porcentaje,
        descuento_online_etiqueta: curso.descuento_online_etiqueta,
        descuento_fecha_fin: curso.descuento_fecha_fin,
        // dLocal Go
        dlocal_habilitado: curso.dlocal_habilitado,
        // Argentina
        es_curso_argentina: curso.es_curso_argentina,
        slug: curso.slug,
    };
}

function CourseContent({ curso, programa }: { curso: CourseFullData; programa: ProgramaClase[] }) {
    return (
        <div className="space-y-8">
            {/* El video, el hook, la tira clave y "¿Para quién es?" se renderizan
                en <CourseIntro>, ARRIBA de la tarjeta de precio. */}

            {/* Schedule / Logística */}
            {(curso.dia_teorico || curso.dia_practico) && (
                <section>
                    <h2 className="font-heading text-2xl font-bold text-earth-900 mb-4">
                        Horarios
                    </h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        {curso.dia_teorico && (
                            <div className="bg-[#FAF6F1] dark:bg-arena rounded-xl p-4 sm:p-5 border border-[#DDD3C4] dark:border-filete">
                                <h3 className="font-semibold text-earth-900 mb-1.5">Clases Teóricas</h3>
                                <p className="text-earth-900/75 dark:text-foreground/80">{curso.dia_teorico}</p>
                                {curso.horario_teorico && (
                                    <p className="text-earth-900/75 dark:text-foreground/80">{curso.horario_teorico}</p>
                                )}
                            </div>
                        )}
                        {curso.dia_practico && (
                            <div className="bg-[#FAF6F1] dark:bg-arena rounded-xl p-4 sm:p-5 border border-[#DDD3C4] dark:border-filete">
                                <h3 className="font-semibold text-earth-900 mb-1.5">Clases Prácticas</h3>
                                <p className="text-earth-900/75 dark:text-foreground/80">{curso.dia_practico}</p>
                                {curso.horario_practico && (
                                    <p className="text-earth-900/75 dark:text-foreground/80">{curso.horario_practico}</p>
                                )}
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Gallery / Carousel — más arriba para mostrar fotos reales de prácticos temprano */}
            {curso.galeria && curso.galeria.length > 0 && (
                <section>
                    <div className="mb-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#7E6D5C] dark:text-piedra">
                            Galería documental
                        </p>
                        <h2 className="font-heading text-xl sm:text-2xl font-bold text-earth-900 mt-0.5">
                            En fotos: el curso y la práctica
                        </h2>
                    </div>
                    <ImageCarousel images={curso.galeria} />
                </section>
            )}

            {/* Que vas a lograr / Description */}
            {(curso.que_vas_a_lograr && curso.que_vas_a_lograr.length > 0) ? (
                <section>
                    <h2 className="font-heading text-2xl font-bold text-earth-900 mb-4">
                        ¿Qué vas a lograr?
                    </h2>
                    <ul className="space-y-3.5">
                        {curso.que_vas_a_lograr.map((item, idx) => (
                            <li key={idx} className="flex items-start gap-3 bg-[#FAF6F1]/65 dark:bg-white/5 p-4 rounded-xl border border-[#DDD3C4]/80 dark:border-filete">
                                <span className="text-[#2D6A4F] dark:text-green-700 mt-1 flex-shrink-0">
                                    <CheckCircle className="w-5 h-5" />
                                </span>
                                <span className="text-base sm:text-lg text-foreground/85 leading-relaxed">{item}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            ) : curso.descripcion && (
                <section>
                    <h2 className="font-heading text-2xl font-bold text-earth-900 mb-4">
                        Descripción del Curso
                    </h2>
                    <div className="prose prose-lg max-w-none text-foreground/80">
                        {curso.descripcion.split('\n').map((paragraph, idx) => (
                            <p key={idx}>{paragraph}</p>
                        ))}
                    </div>
                </section>
            )}

            {/* Programa del Curso */}
            {programa.length > 0 && (
                <>
                    <ProgramaSection
                        clases={programa}
                        diaTeortico={curso.dia_teorico}
                        horarioTeorico={curso.horario_teorico}
                        diaPractico={curso.dia_practico}
                        horarioPractico={curso.horario_practico}
                        teoricasPresenciales={curso.teoricas_presenciales}
                    />
                    {/* Cierre después del programa: acá la persona ya sabe qué va a aprender */}
                    <InlineEnrollCta
                        origen="post_programa"
                        titulo="Ya viste todo lo que vas a aprender"
                        subtitulo="Reservá tu lugar ahora y definí la forma de pago después."
                    />
                </>
            )}

            {/* Testimonios Section */}
            {curso.testimonios && curso.testimonios.length > 0 && (
                <section className="bg-[#FAF6F1] dark:bg-arena rounded-2xl p-6 sm:p-8 border border-[#DDD3C4] dark:border-filete">
                    <h2 className="font-heading text-2xl font-bold text-earth-900 mb-6 flex items-center gap-2">
                        <Quote className="w-6 h-6 text-[#2D6A4F] dark:text-green-700" />
                        Lo que dicen nuestros alumnos
                    </h2>
                    <div className="grid md:grid-cols-2 gap-6">
                        {curso.testimonios.map((testimonio) => (
                            <div key={testimonio.id} className="bg-white dark:bg-card p-6 rounded-xl shadow-sm border border-[#DDD3C4]/70 dark:border-filete">
                                <p className="italic text-foreground/85 leading-relaxed mb-4">"{testimonio.texto}"</p>
                                <div className="flex items-center gap-3">
                                    {testimonio.foto_url ? (
                                        <div className="relative w-10 h-10 rounded-full overflow-hidden border border-[#DDD3C4] dark:border-filete flex-shrink-0">
                                            <Image
                                                src={testimonio.foto_url}
                                                alt={testimonio.nombre}
                                                fill
                                                sizes="40px"
                                                className="object-cover object-[50%_18%]"
                                            />
                                        </div>
                                    ) : (
                                        <div className="w-10 h-10 bg-[#EBF2EC] dark:bg-salvia rounded-full flex items-center justify-center text-[#2D6A4F] dark:text-green-700 font-bold flex-shrink-0">
                                            {testimonio.nombre.charAt(0)}
                                        </div>
                                    )}
                                    <span className="font-bold text-earth-900">{testimonio.nombre}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Cierre después de la prueba social */}
            {curso.testimonios && curso.testimonios.length > 0 && (
                <InlineEnrollCta
                    origen="post_testimonios"
                    titulo="Sumate a los que ya lo hicieron"
                    subtitulo="Dejás tus datos en un minuto y te guiamos desde ahí."
                />
            )}

            {/* Certification */}
            {curso.certificacion && (
                <section>
                    <h2 className="font-heading text-2xl font-bold text-earth-900 mb-4 flex items-center gap-2">
                        <Award className="w-6 h-6 text-[#2D6A4F] dark:text-green-700" />
                        Certificación
                    </h2>
                    <div className="bg-[#FAF6F1] dark:bg-arena rounded-xl p-6 border border-[#DDD3C4] dark:border-filete">
                        <p className="text-earth-900/90 dark:text-foreground/90 leading-relaxed">{curso.certificacion}</p>
                    </div>
                </section>
            )}

            {/* Teacher Section — Editorial boutique con retrato sin recortes */}
            {curso.docentes && (
                <section className="rounded-2xl bg-[#FAF6F1] dark:bg-arena border border-[#DDD3C4] dark:border-filete p-6 md:p-8 shadow-sm">
                    <div className="flex flex-col sm:flex-row gap-6 items-start">
                        <div className="relative w-28 h-36 sm:w-32 sm:h-40 rounded-2xl overflow-hidden border border-[#DDD3C4] dark:border-filete bg-[#F2EAE0] dark:bg-card shadow-sm flex-shrink-0">
                            {curso.docentes.foto_url ? (
                                <Image
                                    src={curso.docentes.foto_url}
                                    alt={curso.docentes.nombre}
                                    fill
                                    sizes="128px"
                                    className="object-cover object-[50%_18%]"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-[#7E6D5C]">
                                    <User className="w-10 h-10" />
                                </div>
                            )}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#C75B39] dark:text-terracota mb-1">
                                Docente a cargo
                            </p>
                            <h2 className="font-heading text-2xl sm:text-[1.65rem] font-bold text-earth-900 leading-snug mb-3">
                                {curso.docentes.nombre}
                            </h2>
                            {curso.docentes.descripcion && (
                                <div className="space-y-2.5 text-base text-earth-900/85 dark:text-foreground/85 leading-relaxed">
                                    {curso.docentes.descripcion
                                        .split('\n')
                                        .map((p) => p.trim())
                                        .filter(Boolean)
                                        .map((p, i) => (
                                            <p key={i}>{p}</p>
                                        ))}
                                </div>
                            )}
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}

function RelatedCourses({ courses }: { courses: RelatedCourse[] }) {
    if (courses.length === 0) return null;

    return (
        <section className="mt-16 pt-12 border-t border-earth-900/10">
            <Container>
                <h2 className="font-heading text-3xl font-bold text-earth-900 mb-8 text-center">
                    Cursos Relacionados
                </h2>
                <div className="grid md:grid-cols-3 gap-6">
                    {courses.map((course) => (
                        <Link
                            key={course.id}
                            href={`/cursos/${course.slug || course.id}`}
                            className="group bg-background rounded-lg shadow-sm border border-earth-900/10 overflow-hidden hover:shadow-md transition-shadow"
                        >
                            <div className="relative h-40 overflow-hidden">
                                {course.imagen_portada ? (
                                    <Image
                                        src={course.imagen_portada}
                                        alt={course.nombre}
                                        fill
                                        className="object-cover group-hover:scale-105 transition-transform"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-gradient-to-br from-green-700/20 to-earth-900/10" />
                                )}
                                <div className="absolute top-2 left-2">
                                    <DiscountBadge
                                        porcentaje={course.descuento_porcentaje}
                                        etiqueta={course.descuento_etiqueta}
                                        fechaFin={course.descuento_fecha_fin}
                                        cuposTotales={course.descuento_cupos_totales}
                                        cuposUsados={course.descuento_cupos_usados}
                                        className="shadow-sm text-xs px-2 py-0.5"
                                    />
                                </div>
                            </div>
                            <div className="p-4">
                                <h3 className="font-heading font-semibold text-earth-900 group-hover:text-green-700 transition-colors">
                                    {course.nombre}
                                </h3>
                                <div className="mt-2 text-left">
                                    <PriceDisplay
                                        precioOriginal={course.precio || 0}
                                        cantidadCuotas={course.cantidad_cuotas}
                                        descuentoPorcentaje={course.descuento_porcentaje}
                                        descuentoCuposTotales={course.descuento_cupos_totales}
                                        descuentoCuposUsados={course.descuento_cupos_usados}
                                        descuentoEtiqueta={null}
                                        descuentoFechaFin={course.descuento_fecha_fin}
                                        variant="card"
                                        className="items-start"
                                    />
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </Container>
        </section>
    );
}

export default async function CourseDetailPage({ params }: PageProps) {
    const { slug } = await params;
    const curso = await getCourse(slug);

    if (!curso) {
        notFound();
    }

    const relatedCourses = await getRelatedCourses(curso.categoria, curso.id);
    const faqs = await getFAQs(curso.id);
    const programa = await getPrograma(curso.id);

    return (
        <main className="pb-28 md:pb-16">
            <CourseTracker courseId={curso.id} />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "Course",
                        name: curso.nombre,
                        description: curso.descripcion,
                        provider: {
                            "@type": "Organization",
                            name: "CEUTA Uruguay",
                            sameAs: "https://ceuta.org.uy",
                        },
                        offers: {
                            "@type": "Offer",
                            price: curso.precio,
                            priceCurrency: curso.es_curso_argentina ? "ARS" : "UYU",
                            category: "Paid",
                        },
                        hasCourseInstance: {
                            "@type": "CourseInstance",
                            courseMode:
                                curso.modalidad?.toLowerCase() === "online"
                                    ? "online"
                                    : curso.modalidad?.toLowerCase() === "hibrido"
                                        ? "blended"
                                        : "onsite",
                            startDate: curso.fecha_inicio,
                            location: curso.lugar,
                            courseWorkload: curso.duracion,
                        },
                        image: curso.imagen_portada,
                    }).replace(/<\/script>/g, '<\\/script>'),
                }}
            />
            {/* Header with Image */}
            <CourseHeader curso={curso} />

            {/*
              * Todo lo que puede inscribir vive dentro del provider: sidebar, CTA
              * del contenido, cierre final y la barra fija del pie. Un solo modal,
              * un solo precio.
              */}
            <CourseEnrollProvider curso={toEnrollData(curso)}>
                {/*
                  * Orden en celular = orden del DOM: promesa -> precio -> resto.
                  * En escritorio la colocación explícita deja todo como estaba:
                  * intro y resto apilados en las dos columnas de la izquierda, y
                  * la tarjeta de precio a la derecha ocupando las dos filas, para
                  * que siga siendo sticky a lo largo de toda la página.
                  * No se usan clases `order-*`: acá el DOM ya está en el orden que
                  * queremos para celular, y en lg mandan col-start/row-start.
                  */}
                <Container>
                    <div className="grid gap-8 mt-8 lg:grid-cols-3">
                        {/* 1 · La promesa, antes que el precio */}
                        <div className="min-w-0 lg:col-span-2 lg:col-start-1 lg:row-start-1">
                            <CourseIntro
                                videoUrl={curso.video_url}
                                hook={curso.transformacion_hook}
                                publicoObjetivo={curso.publico_objetivo}
                                fechaInicio={curso.fecha_inicio}
                                fechaAConfirmar={curso.fecha_a_confirmar}
                                duracion={curso.duracion}
                                esHibridoConOnline={curso.modalidad === 'hibrido' && curso.permite_online === true}
                                modalidad={curso.modalidad}
                            />
                        </div>

                        {/* 2 · Precio + CTA */}
                        <div className="min-w-0 lg:col-start-3 lg:row-start-1 lg:row-span-2">
                            <CourseSidebarClient />
                        </div>

                        {/* 3 · El detalle que sostiene el precio */}
                        <div className="min-w-0 lg:col-span-2 lg:col-start-1 lg:row-start-2">
                            <CourseContent curso={curso} programa={programa} />
                        </div>
                    </div>
                </Container>

                {/* FAQs Section */}
                {faqs.length > 0 && (
                    <Container>
                        <FAQSection faqs={faqs} />
                    </Container>
                )}

                {/* Cierre final: última pantalla útil antes de los cursos relacionados */}
                <Container>
                    <div className="mt-10">
                        <InlineEnrollCta
                            origen="post_faq"
                            titulo="¿Te quedó alguna duda?"
                            subtitulo="Escribinos y te la sacamos, o reservá tu cupo directamente."
                            mostrarWhatsapp
                        />
                    </div>
                </Container>

                {/* Related Courses */}
                <RelatedCourses courses={relatedCourses} />
            </CourseEnrollProvider>
        </main>
    );
}
