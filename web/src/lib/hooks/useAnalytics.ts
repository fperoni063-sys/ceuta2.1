'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import { trackEvent } from '@/app/actions/analytics';
import { sitioDeOrigen } from '@/lib/utils/sitioDeOrigen';
import Cookies from 'js-cookie';

const SESSION_COOKIE_NAME = 'ceuta_analytics_sid';
const SESSION_DURATION_DAYS = 30;
const ORIGEN_STORAGE_KEY = 'ceuta_origen';

export function useAnalytics() {
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // Initialize cookie synchronously on first render to avoid race condition
    const [sessionId] = useState<string | null>(() => {
        if (typeof window === 'undefined') return null;
        let sid = Cookies.get(SESSION_COOKIE_NAME);
        if (!sid) {
            sid = uuidv4();
            // Use 'Lax' instead of 'Strict' so cookie is sent on Magic Link navigation
            Cookies.set(SESSION_COOKIE_NAME, sid, { expires: SESSION_DURATION_DAYS, sameSite: 'Lax' });
        }
        return sid;
    });

    // Persistir ?origen= / ?utm_source= / ?ref= durante la sesión para que no se pierda
    // si la persona entra a /cursos?origen=ig y después abre un curso puntual.
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const origenUrl =
            searchParams.get('origen') ||
            searchParams.get('utm_source') ||
            searchParams.get('ref');
        if (origenUrl) {
            try {
                window.sessionStorage.setItem(ORIGEN_STORAGE_KEY, origenUrl);
            } catch {
                // Modo privado o almacenamiento bloqueado
            }
        }
    }, [searchParams]);

    // Track Hook
    const track = useCallback(async (eventName: string, data?: {
        category?: string;
        courseId?: number;
        metadata?: Record<string, any>;
    }) => {
        // Los enlaces de Ceuta marcan el origen con ?origen= (whatsapp, instagram, vivero_x...):
        // si no hay utm_source en la URL actual, usamos ?origen=, ?ref= o el guardado en sesión.
        let origenGuardado: string | null = null;
        if (typeof window !== 'undefined') {
            try {
                origenGuardado = window.sessionStorage.getItem(ORIGEN_STORAGE_KEY);
            } catch {
                origenGuardado = null;
            }
        }
        const utm = {
            source:
                searchParams.get('utm_source') ||
                searchParams.get('origen') ||
                searchParams.get('ref') ||
                origenGuardado,
            medium: searchParams.get('utm_medium'),
            campaign: searchParams.get('utm_campaign'),
        };

        await trackEvent(eventName, {
            ...data,
            pagePath: pathname,
            referrer: sitioDeOrigen(),
            utm: {
                source: utm.source,
                medium: utm.medium,
                campaign: utm.campaign
            }
        });
    }, [pathname, searchParams]);

    return { track, sessionId };
}
