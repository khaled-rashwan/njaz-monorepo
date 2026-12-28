'use client';

import { ReactNode, useEffect, useState } from 'react';
import { configureAmplifyAuth, clearAuthAndSignOut } from '@njaz/shared-auth';
import { getCurrentUser, fetchAuthSession } from 'aws-amplify/auth';

interface AmplifyProviderProps {
    children: ReactNode;
}

// Get the path based on build environment
async function loadAmplifyConfig() {
    try {
        // The amplify_outputs.json is in the app root (copied from shared-backend)
        const outputs = await import('../../amplify_outputs.json');
        return outputs.default || outputs;
    } catch (e) {
        console.error('❌ Failed to load amplify_outputs.json:', e);
        console.error('Run npm run sync-amplify first');
        return null;
    }
}

/**
 * Verify auth session and handle revoked tokens
 */
async function verifyAuthSession(): Promise<void> {
    try {
        await getCurrentUser();
        const session = await fetchAuthSession();
        if (!session.tokens?.accessToken) {
            throw new Error('No active tokens in Cognito session');
        }
        console.log('✅ Auth session and tokens are valid');
    } catch (error: any) {
        const message = error?.message || '';
        console.warn('⚠️ Stale or invalid auth session found, clearing tokens:', message);
        try {
            await clearAuthAndSignOut();
        } catch (signOutError) {
            console.warn('⚠️ Failed to clear stale auth session:', signOutError);
        }
    }
}

/**
 * Amplify Provider for Next.js apps
 * 
 * Configures Amplify with cookie-based storage for cross-domain SSO.
 * This component should wrap your app's root layout.
 * 
 * NOTE: We intentionally reconfigure Amplify on every page load to ensure
 * the cookie storage is properly initialized for cross-subdomain auth.
 */
export function AmplifyProvider({ children }: AmplifyProviderProps) {
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        let mounted = true;
        async function configure() {
            try {
                console.log('🔧 Configuring Amplify...');
                const config = await loadAmplifyConfig();
                if (config) {
                    configureAmplifyAuth(config);
                    console.log('✅ Amplify configured successfully');

                    // Verify auth session after configuration
                    await verifyAuthSession();
                } else {
                    console.error('❌ Failed to configure Amplify - config is null');
                }
            } catch (error) {
                console.error('❌ Unexpected error during Amplify initialization:', error);
            } finally {
                if (mounted) {
                    setIsReady(true);
                }
            }
        }
        configure();
        return () => {
            mounted = false;
        };
    }, []);

    if (!isReady) {
        return (
            <div className="min-h-screen flex items-center justify-center futuristic-bg">
                <div className="w-12 h-12 border-4 border-cyan-500/30 border-t-cyan-500 rounded-full animate-spin" />
            </div>
        );
    }

    return <>{children}</>;
}
