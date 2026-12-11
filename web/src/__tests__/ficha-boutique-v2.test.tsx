import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CourseEnrollProvider, CourseEnrollData } from '@/components/cursos/CourseEnrollContext';
import { CourseSidebarClient } from '@/components/cursos/CourseSidebarClient';

jest.mock('@/components/cursos/EnrollmentModal', () => ({ EnrollmentModal: () => null }));
jest.mock('@/components/cursos/CourseStickyCta', () => ({ CourseStickyCta: () => null }));

const futuro = new Date(Date.now() + 14 * 86400000).toISOString();

const cursoPagoUnico: CourseEnrollData = {
    id: 201,
    nombre: 'Botiquín natural en casa',
    precio: 4500,
    cantidad_cuotas: 1,
    duracion: '4 semanas',
    lugar: 'Montevideo',
    lugar_a_confirmar: false,
    departamento_probable: null,
    fecha_inicio: '2027-02-04',
    fecha_a_confirmar: false,
    link_mercado_pago: null,
    modalidad: 'hibrido',
    permite_online: true,
    precio_online: 3500,
    descuento_porcentaje: 20,
    descuento_online_porcentaje: 20,
    descuento_cupos_totales: 100,
    descuento_cupos_usados: 0,
    descuento_etiqueta: '20% OFF Inscripción anticipada',
    descuento_online_etiqueta: '20% OFF Inscripción anticipada',
    descuento_fecha_fin: futuro,
    es_curso_argentina: false,
};

describe('Ficha boutique v2 — 10% menos de a dos y modo regalo', () => {
    it('muestra 10% menos viniendo de a dos con precio por persona y actualiza al pasar a 100% Virtual', () => {
        window.history.pushState({}, '', '/cursos/botiquin-natural-en-casa');
        render(
            <CourseEnrollProvider curso={cursoPagoUnico}>
                <CourseSidebarClient />
            </CourseEnrollProvider>
        );

        // Completo: $4.500 con 20% = $3.600 -> de a dos (10% menos) = $3.240
        expect(screen.getByText(/Viniendo de a dos:/i)).toBeTruthy();
        expect(screen.getByText(/10% menos c\/u/i)).toBeTruthy();
        expect(screen.getByText(/3\.240/)).toBeTruthy();

        // El bloque de regalo aparece cerrado sin ?origen=regalo y sin pill Modo regalo
        const details = screen.getByText(/Tarjeta de regalo personalizada/i).closest('details');
        expect(details).toBeTruthy();
        expect(details?.open).toBe(false);
        expect(screen.queryByText('Modo regalo')).toBeNull();

        // Cambiar a 100% Virtual: $3.500 con 20% = $2.800 -> de a dos = $2.520
        fireEvent.click(screen.getByRole('button', { name: /100% Virtual/i }));
        expect(screen.getByText(/2\.520/)).toBeTruthy();
    });

    it('con ?origen=regalo abre la tarjeta de regalo y muestra la pill Modo regalo', async () => {
        window.history.pushState({}, '', '/cursos/botiquin-natural-en-casa?origen=regalo');
        render(
            <CourseEnrollProvider curso={cursoPagoUnico}>
                <CourseSidebarClient />
            </CourseEnrollProvider>
        );

        expect(await screen.findByText('Modo regalo')).toBeTruthy();
        await waitFor(() => {
            const details = screen.getByText(/Tarjeta de regalo personalizada/i).closest('details');
            expect(details?.open).toBe(true);
        });
    });

    it('no muestra los beneficios de pago único en cursos en cuotas ni de Argentina', () => {
        window.history.pushState({}, '', '/cursos/curso-cuotas');
        const { unmount } = render(
            <CourseEnrollProvider curso={{ ...cursoPagoUnico, cantidad_cuotas: 3 }}>
                <CourseSidebarClient />
            </CourseEnrollProvider>
        );
        expect(screen.queryByText(/Viniendo de a dos:/i)).toBeNull();
        expect(screen.queryByText(/Tarjeta de regalo personalizada/i)).toBeNull();
        unmount();

        render(
            <CourseEnrollProvider curso={{ ...cursoPagoUnico, es_curso_argentina: true }}>
                <CourseSidebarClient />
            </CourseEnrollProvider>
        );
        expect(screen.queryByText(/Viniendo de a dos:/i)).toBeNull();
        expect(screen.queryByText(/Tarjeta de regalo personalizada/i)).toBeNull();
    });
});
