'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { getCurrentUser } from 'aws-amplify/auth';
import { captureTesterTokenFromUrl, recordClientAppOpen } from '@/lib/play-store-tracker';

/**
 * Lightweight, privacy-safe first-party telemetry beacon.
 * Captures invited Closed Tester tokens (`?t=...`) and sends at most one
 * `app_open` heartbeat per day per platform (Android TWA vs. Web).
 */
export function AppTelemetryBeacon() {
    const pathname = usePathname();

    useEffect(() => {
        let cancelled = false;

        async function ping() {
            captureTesterTokenFromUrl();
            let userId: string | null = null;
            let userEmail: string | null = null;

            try {
                const user = await getCurrentUser();
                userId = user.userId || user.username || null;
                userEmail = user.signInDetails?.loginId || null;
            } catch {
                // Unauthenticated visitor
            }

            if (!cancelled) {
                await recordClientAppOpen({ userId, userEmail });
            }
        }

        ping();
        return () => {
            cancelled = true;
        };
    }, [pathname]);

    return null;
}
