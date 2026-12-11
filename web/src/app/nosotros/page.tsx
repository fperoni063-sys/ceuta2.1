import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/layout/container';
import { Button } from '@/components/ui/button';
import { Award, Sprout, Users, MapPin, Calendar, ArrowRight } from 'lucide-react';

export const metadata: Metadata = {
    title: 'Qué es CEUTA | Centro Uruguayo de Tecnologías Apropiadas',
    description:
        'Más de 35 años formando en permacultura, agroecología, bioconstrucción, plantas medicinales y energías renovables en Uruguay. Entidad capacitadora registrada en el MEC y en INEFOP.',
};

const AREAS = [
    {
        titulo: 'Huerta, agroecología y bosques comestibles',
        texto: 'Producción de alimentos sanos en patios, terrenos y chacras, trabajando con el suelo vivo y el monte nativo como referencia.',
    },
    {
        titulo: 'Bioconstrucción y agua viva',
        texto: 'Construcción natural, eficiencia energética, biopiscinas y ecosistemas filtrantes con prácticas en obras reales en Uruguay.',
    },
    {
        titulo: 'Plantas medicinales y botiquín natural',
        texto: 'Reconocimiento de especies locales, preparados cotidianos y mirada integradora para el cuidado de la salud en casa.',
    },
    {
        titulo: 'Paisajismo ecológico y energías renovables',
        texto: 'Jardines biodiversos con flora nativa, energía solar fotovoltaica y solar térmica aplicados al contexto uruguayo.',
    },
];

export default function NosotrosPage() {
    return (
        <main className="min-h-screen bg-background">
            {/* Hero */}
            <section className="border-b border-earth-900/10 bg-gradient-to-b from-green-700/10 via-background to-background py-16 md:py-24">
                <Container>
                    <div className="max-w-3xl space-y-6">
                        <p className="text-xs font-semibold uppercase tracking-widest text-green-700">
                            Centro Uruguayo de Tecnologías Apropiadas
                        </p>
                        <h1 className="font-heading text-4xl font-bold tracking-tight text-earth-900 dark:text-foreground md:text-5xl">
                            Más de 35 años aprendiendo haciendo en Uruguay
                        </h1>
                        <p className="text-lg leading-relaxed text-foreground/80">
                            CEUTA es una organización civil sin fines de lucro que promueve tecnologías
                            apropiadas, sustentables y accesibles para mejorar la calidad de vida de las
                            personas y el cuidado del ambiente. Nuestros cursos combinan clases en vivo con
                            jornadas prácticas reales junto a docentes que trabajan en territorio.
                        </p>
                        <div className="flex flex-wrap gap-3 pt-2">
                            <Button asChild size="lg">
                                <Link href="/cursos">
                                    Explorar cursos activos
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                            </Button>
                            <Button asChild variant="outline" size="lg">
                                <Link href="/contacto">Contactar al equipo</Link>
                            </Button>
                        </div>
                    </div>
                </Container>
            </section>

            {/* Pilares */}
            <section className="py-14 md:py-20">
                <Container>
                    <div className="grid gap-6 md:grid-cols-3">
                        <div className="rounded-2xl border border-earth-900/10 bg-background p-6 shadow-sm">
                            <Award className="mb-4 h-7 w-7 text-green-700" />
                            <h2 className="font-heading text-xl font-bold text-earth-900 dark:text-foreground">
                                Respaldo institucional
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                                Entidad capacitadora registrada en el Ministerio de Educación y Cultura (MEC)
                                y en INEFOP. Todos nuestros cursos entregan certificado digital oficial de
                                participación o aprobación.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-earth-900/10 bg-background p-6 shadow-sm">
                            <Sprout className="mb-4 h-7 w-7 text-green-700" />
                            <h2 className="font-heading text-xl font-bold text-earth-900 dark:text-foreground">
                                Enfoque práctico real
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                                Enseñamos desde la experiencia concreta en Uruguay: proveedores locales,
                                especies nativas, obras y chacras reales, sin requisitos previos para
                                empezar.
                            </p>
                        </div>

                        <div className="rounded-2xl border border-earth-900/10 bg-background p-6 shadow-sm">
                            <Users className="mb-4 h-7 w-7 text-green-700" />
                            <h2 className="font-heading text-xl font-bold text-earth-900 dark:text-foreground">
                                Presencial y 100% online
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                                Las clases teóricas por Zoom quedan grabadas para ver a tu ritmo, y en la
                                mayoría de nuestros cursos podés sumar las prácticas presenciales o cursar
                                totalmente a distancia desde cualquier departamento.
                            </p>
                        </div>
                    </div>
                </Container>
            </section>

            {/* Áreas de formación */}
            <section className="border-y border-earth-900/10 bg-secondary/40 py-14 md:py-20">
                <Container>
                    <div className="max-w-2xl mb-10">
                        <h2 className="font-heading text-3xl font-bold text-earth-900 dark:text-foreground">
                            Áreas de formación
                        </h2>
                        <p className="mt-2 text-foreground/75">
                            Cursos cortos intensivos y formaciones de temporada abiertos a toda persona con
                            ganas de aprender.
                        </p>
                    </div>
                    <div className="grid gap-6 md:grid-cols-2">
                        {AREAS.map((area) => (
                            <div
                                key={area.titulo}
                                className="rounded-2xl border border-earth-900/10 bg-background p-6"
                            >
                                <h3 className="font-heading text-lg font-bold text-earth-900 dark:text-foreground">
                                    {area.titulo}
                                </h3>
                                <p className="mt-2 text-sm leading-relaxed text-foreground/75">
                                    {area.texto}
                                </p>
                            </div>
                        ))}
                    </div>
                </Container>
            </section>

            {/* Sede y contacto */}
            <section className="py-14 md:py-20">
                <Container>
                    <div className="rounded-2xl border border-earth-900/10 bg-background p-8 md:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                        <div className="space-y-2 max-w-xl">
                            <h2 className="font-heading text-2xl font-bold text-earth-900 dark:text-foreground">
                                ¿Querés conocer los próximos inicios?
                            </h2>
                            <p className="text-sm text-foreground/75 flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-green-700 shrink-0" />
                                Av. 18 de Julio 1220, piso 5, Montevideo — Uruguay
                            </p>
                            <p className="text-sm text-foreground/75 flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-green-700 shrink-0" />
                                Consultas por WhatsApp al +598 98 910 715 o a info@ceuta.org.uy
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-3">
                            <Button asChild>
                                <Link href="/cursos">Ver cursos disponibles</Link>
                            </Button>
                            <Button asChild variant="outline">
                                <Link href="/calendario">Ver calendario</Link>
                            </Button>
                        </div>
                    </div>
                </Container>
            </section>
        </main>
    );
}
