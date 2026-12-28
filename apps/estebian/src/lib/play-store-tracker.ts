import { generateClient } from 'aws-amplify/data';
import type { Schema } from '@njaz/shared-backend';

export type ClientPlatform =
    | 'android_twa'
    | 'android_browser'
    | 'ios_standalone'
    | 'mobile_web'
    | 'desktop_web';

export type TesterTrack = 'android_closed' | 'web_reviewer';

export interface PlayTesterRecord {
    id: string;
    email: string;
    name: string;
    testerToken: string;
    track: TesterTrack;
    addedToPlayConsole: boolean;
    manualInstallVerified: boolean;
    platformsSeen: ClientPlatform[];
    twaActiveDates: string[];
    allActiveDates: string[];
    firstTwaOpenAt?: string | null;
    lastTwaOpenAt?: string | null;
    lastSeenAt?: string | null;
    lastPlatform?: ClientPlatform | null;
    surveysSubmittedCount: number;
    twaSurveysSubmittedCount: number;
    lastSurveySubmittedAt?: string | null;
    lastSurveyId?: string | null;
    feedbackNotes?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface UserAppTelemetryRecord {
    id: string; // Cognito userId / sub
    email?: string | null;
    platformsSeen: ClientPlatform[];
    twaActiveDates: string[];
    allActiveDates: string[];
    firstTwaOpenAt?: string | null;
    lastTwaOpenAt?: string | null;
    lastSeenAt?: string | null;
    lastPlatform?: ClientPlatform | null;
    surveysSubmittedCount: number;
    twaSurveysSubmittedCount: number;
    lastSurveySubmittedAt?: string | null;
}

export interface PlayLaunchConfig {
    id: string;
    testingStartDate: string; // YYYY-MM-DD
    targetDemoSurveyId: string;
    releaseVersion: string;
    packageName: string;
}

export interface PlayStoreWorkspaceSnapshot {
    testers: PlayTesterRecord[];
    userTelemetry: UserAppTelemetryRecord[];
    config: PlayLaunchConfig;
    storageMode: 'cloud' | 'local_preview';
}

export const PLAY_STORE_CONSTANTS = {
    PACKAGE_NAME: 'org.njaz.estebian',
    DEFAULT_RELEASE: '2 (1.0.1.0)',
    DEFAULT_DEMO_SURVEY_ID: '5cc79dac-8feb-40a5-bcdd-3c16f827614c',
    OPT_IN_URL: 'https://play.google.com/apps/testing/org.njaz.estebian',
    CONSOLE_DASHBOARD_URL:
        'https://play.google.com/console/u/0/developers/6409261112581835009/app/4975182745335393791/app-dashboard',
    CLOSED_TRACK_URL:
        'https://play.google.com/console/u/0/developers/6409261112581835009/app/4975182745335393791/tracks/4699006808500828797',
    PUBLISHING_OVERVIEW_URL:
        'https://play.google.com/console/u/0/developers/6409261112581835009/app/4975182745335393791/publishing',
    PRODUCTION_ORIGIN: 'https://www.estebian.njaz.org',
    PRIVACY_URL: 'https://www.njaz.org/privacy',
};

export const PLAYBOOK_SEED_TESTERS: Array<{
    name: string;
    email: string;
    track: TesterTrack;
    addedToPlayConsole: boolean;
    feedbackNotes?: string;
}> = [
    {
        name: 'Khaled Rashwan',
        email: 'khaled.rashwan.rashed@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
        feedbackNotes: 'Owner device (Android)',
    },
    {
        name: 'Dina Adel Helal',
        email: 'dina.adel.helal@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
    },
    {
        name: 'Menna Rashwan',
        email: 'mennarashwan022@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
    },
    {
        name: 'Eman Rashwan',
        email: 'eashedeman54@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
        feedbackNotes: 'Confirm native Google Play Store (Huawei tablet)',
    },
    {
        name: 'Mariam Rashed',
        email: 'mariamrashed556@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
    },
    {
        name: 'Marwa Rashed',
        email: 'marwa.r.rashed@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
    },
    {
        name: 'Amira Rashed',
        email: 'amirarashed710@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
    },
    {
        name: 'Samia Gomaa',
        email: 'samiagomaa879@gmail.com',
        track: 'android_closed',
        addedToPlayConsole: true,
    },
    {
        name: 'Somia Mahmoud',
        email: 'sm2328@fayoum.edu.eg',
        track: 'android_closed',
        addedToPlayConsole: true,
        feedbackNotes: 'Edu Google account — verify Play Store opt-in access',
    },
    {
        name: 'Dalia Ahmed',
        email: 'dalia.ahmed2403@gmail.com',
        track: 'web_reviewer',
        addedToPlayConsole: false,
        feedbackNotes: 'iOS / Web Researcher (surveys & scales UX)',
    },
];

const LS_TESTER_TOKEN_KEY = 'estebian_tester_token';
const LS_LAST_HEARTBEAT_PREFIX = 'estebian_hb_';
const LS_LOCAL_TESTERS_KEY = 'estebian_play_testers_local_v1';
const LS_LOCAL_TELEMETRY_KEY = 'estebian_app_telemetry_local_v1';
const LS_LOCAL_CONFIG_KEY = 'estebian_play_config_local_v1';

let trackerClientCache: any = null;
function getTrackerClient() {
    if (!trackerClientCache) {
        trackerClientCache = generateClient<Schema>();
    }
    return trackerClientCache;
}

export function generateTesterToken(seedEmail?: string): string {
    const prefix = seedEmail
        ? seedEmail
              .split('@')[0]
              .replace(/[^a-zA-Z0-9]/g, '')
              .toLowerCase()
              .slice(0, 6)
        : 'tst';
    const rand = Math.random().toString(36).slice(2, 7);
    return `${prefix || 'tst'}_${rand}`;
}

export function detectClientPlatform(): ClientPlatform {
    if (typeof window === 'undefined') return 'desktop_web';

    // Optional localhost simulation query param for local QA
    if (window.location.hostname === 'localhost') {
        const params = new URLSearchParams(window.location.search);
        const sim = params.get('sim_platform') as ClientPlatform | null;
        if (
            sim &&
            [
                'android_twa',
                'android_browser',
                'ios_standalone',
                'mobile_web',
                'desktop_web',
            ].includes(sim)
        ) {
            return sim;
        }
    }

    const ua = navigator.userAgent || '';
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isMobile = isAndroid || isIOS || /Mobile/i.test(ua);

    const hasAndroidAppReferrer =
        typeof document !== 'undefined' &&
        document.referrer.startsWith('android-app://');

    const isStandaloneDisplay =
        window.matchMedia?.('(display-mode: standalone)').matches ||
        window.matchMedia?.('(display-mode: fullscreen)').matches ||
        (navigator as any).standalone === true;

    if (hasAndroidAppReferrer || (isAndroid && isStandaloneDisplay)) {
        return 'android_twa';
    }

    if (isIOS && isStandaloneDisplay) {
        return 'ios_standalone';
    }

    if (isAndroid) {
        return 'android_browser';
    }

    return isMobile ? 'mobile_web' : 'desktop_web';
}

export function captureTesterTokenFromUrl(): string | null {
    if (typeof window === 'undefined') return null;
    try {
        const params = new URLSearchParams(window.location.search);
        const fromUrl = (params.get('t') || params.get('tester') || '').trim();
        if (fromUrl && /^[a-zA-Z0-9_-]{3,48}$/.test(fromUrl)) {
            localStorage.setItem(LS_TESTER_TOKEN_KEY, fromUrl);
            return fromUrl;
        }
        return localStorage.getItem(LS_TESTER_TOKEN_KEY);
    } catch {
        return null;
    }
}

/* ============================================================================
 * LOCAL PREVIEW FALLBACK HELPERS (Used automatically before backend redeploy)
 * ========================================================================== */

function getDefaultConfig(): PlayLaunchConfig {
    return {
        id: 'PLAY_LAUNCH_CONFIG',
        testingStartDate: new Date().toISOString().slice(0, 10),
        targetDemoSurveyId: PLAY_STORE_CONSTANTS.DEFAULT_DEMO_SURVEY_ID,
        releaseVersion: PLAY_STORE_CONSTANTS.DEFAULT_RELEASE,
        packageName: PLAY_STORE_CONSTANTS.PACKAGE_NAME,
    };
}

function readLocalTesters(): PlayTesterRecord[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(LS_LOCAL_TESTERS_KEY);
        if (!raw) {
            const seeded: PlayTesterRecord[] = PLAYBOOK_SEED_TESTERS.map((item) => ({
                id: crypto.randomUUID(),
                email: item.email.toLowerCase(),
                name: item.name,
                testerToken: generateTesterToken(item.email),
                track: item.track,
                addedToPlayConsole: item.addedToPlayConsole,
                manualInstallVerified: false,
                platformsSeen: [],
                twaActiveDates: [],
                allActiveDates: [],
                surveysSubmittedCount: 0,
                twaSurveysSubmittedCount: 0,
                feedbackNotes: item.feedbackNotes || '',
                createdAt: new Date().toISOString(),
            }));
            localStorage.setItem(LS_LOCAL_TESTERS_KEY, JSON.stringify(seeded));
            return seeded;
        }
        return JSON.parse(raw);
    } catch {
        return [];
    }
}

function writeLocalTesters(list: PlayTesterRecord[]) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(LS_LOCAL_TESTERS_KEY, JSON.stringify(list));
}

function readLocalTelemetry(): UserAppTelemetryRecord[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = localStorage.getItem(LS_LOCAL_TELEMETRY_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch {
        return [];
    }
}

function writeLocalTelemetry(list: UserAppTelemetryRecord[]) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(LS_LOCAL_TELEMETRY_KEY, JSON.stringify(list));
}

function readLocalConfig(): PlayLaunchConfig {
    if (typeof window === 'undefined') return getDefaultConfig();
    try {
        const raw = localStorage.getItem(LS_LOCAL_CONFIG_KEY);
        return raw ? { ...getDefaultConfig(), ...JSON.parse(raw) } : getDefaultConfig();
    } catch {
        return getDefaultConfig();
    }
}

function writeLocalConfig(cfg: PlayLaunchConfig) {
    if (typeof window === 'undefined') return;
    localStorage.setItem(LS_LOCAL_CONFIG_KEY, JSON.stringify(cfg));
}

function mergeUnique<T extends string>(arr: T[] | undefined | null, val?: T | null): T[] {
    const base = Array.isArray(arr) ? [...arr] : [];
    if (val) base.push(val);
    return Array.from(new Set(base));
}

function applyTelemetryLocally(params: {
    eventType: 'app_open' | 'survey_submitted';
    platform: ClientPlatform;
    testerToken?: string | null;
    userEmail?: string | null;
    userId?: string | null;
    surveyId?: string | null;
}) {
    if (typeof window === 'undefined') return;
    const now = new Date().toISOString();
    const today = now.slice(0, 10);
    const isTwa = params.platform === 'android_twa';
    const isSubmit = params.eventType === 'survey_submitted';
    const normEmail = params.userEmail?.trim().toLowerCase();

    if (params.testerToken || normEmail) {
        const testers = readLocalTesters();
        let changed = false;
        const updated = testers.map((t) => {
            const matches =
                (params.testerToken && t.testerToken === params.testerToken) ||
                (normEmail && t.email.trim().toLowerCase() === normEmail);
            if (!matches) return t;
            changed = true;
            return {
                ...t,
                platformsSeen: mergeUnique(t.platformsSeen, params.platform),
                allActiveDates: mergeUnique(t.allActiveDates, today).sort(),
                twaActiveDates: isTwa
                    ? mergeUnique(t.twaActiveDates, today).sort()
                    : t.twaActiveDates || [],
                firstTwaOpenAt: isTwa ? t.firstTwaOpenAt || now : t.firstTwaOpenAt,
                lastTwaOpenAt: isTwa ? now : t.lastTwaOpenAt,
                lastSeenAt: now,
                lastPlatform: params.platform,
                surveysSubmittedCount: (t.surveysSubmittedCount || 0) + (isSubmit ? 1 : 0),
                twaSurveysSubmittedCount:
                    (t.twaSurveysSubmittedCount || 0) + (isSubmit && isTwa ? 1 : 0),
                lastSurveySubmittedAt: isSubmit ? now : t.lastSurveySubmittedAt,
                lastSurveyId: isSubmit && params.surveyId ? params.surveyId : t.lastSurveyId,
                updatedAt: now,
            };
        });
        if (changed) writeLocalTesters(updated);
    }

    if (params.userId) {
        const list = readLocalTelemetry();
        const idx = list.findIndex((item) => item.id === params.userId);
        const existing: UserAppTelemetryRecord =
            idx >= 0
                ? list[idx]
                : {
                      id: params.userId,
                      email: normEmail || null,
                      platformsSeen: [],
                      twaActiveDates: [],
                      allActiveDates: [],
                      surveysSubmittedCount: 0,
                      twaSurveysSubmittedCount: 0,
                  };

        const next: UserAppTelemetryRecord = {
            ...existing,
            email: normEmail || existing.email,
            platformsSeen: mergeUnique(existing.platformsSeen, params.platform),
            allActiveDates: mergeUnique(existing.allActiveDates, today).sort(),
            twaActiveDates: isTwa
                ? mergeUnique(existing.twaActiveDates, today).sort()
                : existing.twaActiveDates || [],
            firstTwaOpenAt: isTwa ? existing.firstTwaOpenAt || now : existing.firstTwaOpenAt,
            lastTwaOpenAt: isTwa ? now : existing.lastTwaOpenAt,
            lastSeenAt: now,
            lastPlatform: params.platform,
            surveysSubmittedCount: (existing.surveysSubmittedCount || 0) + (isSubmit ? 1 : 0),
            twaSurveysSubmittedCount:
                (existing.twaSurveysSubmittedCount || 0) + (isSubmit && isTwa ? 1 : 0),
            lastSurveySubmittedAt: isSubmit ? now : existing.lastSurveySubmittedAt,
        };

        if (idx >= 0) list[idx] = next;
        else list.push(next);
        writeLocalTelemetry(list);
    }
}

/* ============================================================================
 * CLIENT TELEMETRY RECORDING (App Open + Survey Submission)
 * ========================================================================== */

const RECORD_TELEMETRY_MUTATION = /* GraphQL */ `
    mutation RecordAppTelemetry(
        $eventType: String!
        $platform: String!
        $testerToken: String
        $userEmail: String
        $userId: String
        $surveyId: String
    ) {
        recordAppTelemetry(
            eventType: $eventType
            platform: $platform
            testerToken: $testerToken
            userEmail: $userEmail
            userId: $userId
            surveyId: $surveyId
        )
    }
`;

export async function recordClientAppOpen(opts?: {
    userId?: string | null;
    userEmail?: string | null;
}): Promise<void> {
    if (typeof window === 'undefined') return;
    const testerToken = captureTesterTokenFromUrl();
    const userId = opts?.userId || null;
    const userEmail = opts?.userEmail || null;

    // Only ping if we can attribute to a signed-in user or an invited tester token
    if (!testerToken && !userId && !userEmail) return;

    const platform = detectClientPlatform();
    const today = new Date().toISOString().slice(0, 10);
    const dedupKey = `${LS_LAST_HEARTBEAT_PREFIX}${today}_${platform}_${userId || testerToken || userEmail}`;

    try {
        if (localStorage.getItem(dedupKey) === '1') return;
        localStorage.setItem(dedupKey, '1');
    } catch {
        // Ignore storage quota errors
    }

    // Always mirror locally for instant dev preview
    applyTelemetryLocally({
        eventType: 'app_open',
        platform,
        testerToken,
        userEmail,
        userId,
    });

    try {
        const client = getTrackerClient();
        await client.graphql({
            query: RECORD_TELEMETRY_MUTATION,
            variables: {
                eventType: 'app_open',
                platform,
                testerToken: testerToken || undefined,
                userEmail: userEmail || undefined,
                userId: userId || undefined,
            },
            authMode: userId ? 'userPool' : 'apiKey',
        });
    } catch {
        // Silently ignore if backend mutation is not yet deployed on current environment
    }
}

export async function recordClientSurveySubmitted(opts: {
    surveyId: string;
    userId?: string | null;
    userEmail?: string | null;
}): Promise<void> {
    if (typeof window === 'undefined') return;
    const testerToken = captureTesterTokenFromUrl();
    const userId = opts.userId || null;
    const userEmail = opts.userEmail || null;

    if (!testerToken && !userId && !userEmail) return;

    const platform = detectClientPlatform();

    applyTelemetryLocally({
        eventType: 'survey_submitted',
        platform,
        testerToken,
        userEmail,
        userId,
        surveyId: opts.surveyId,
    });

    try {
        const client = getTrackerClient();
        await client.graphql({
            query: RECORD_TELEMETRY_MUTATION,
            variables: {
                eventType: 'survey_submitted',
                platform,
                testerToken: testerToken || undefined,
                userEmail: userEmail || undefined,
                userId: userId || undefined,
                surveyId: opts.surveyId,
            },
            authMode: userId ? 'userPool' : 'apiKey',
        });
    } catch {
        // Silently ignore before backend redeploy
    }
}

/* ============================================================================
 * ADMIN PLAY STORE GRAPHQL QUERIES & MUTATIONS (WITH SEAMLESS FALLBACK)
 * ========================================================================== */

const LIST_TESTERS_QUERY = /* GraphQL */ `
    query ListEstebianPlayTesters($nextToken: String) {
        listEstebianPlayTesters(limit: 200, nextToken: $nextToken) {
            items {
                id
                email
                name
                testerToken
                track
                addedToPlayConsole
                manualInstallVerified
                platformsSeen
                twaActiveDates
                allActiveDates
                firstTwaOpenAt
                lastTwaOpenAt
                lastSeenAt
                lastPlatform
                surveysSubmittedCount
                twaSurveysSubmittedCount
                lastSurveySubmittedAt
                lastSurveyId
                feedbackNotes
                createdAt
                updatedAt
            }
            nextToken
        }
    }
`;

const LIST_TELEMETRIES_QUERY = /* GraphQL */ `
    query ListEstebianAppTelemetries($nextToken: String) {
        listEstebianAppTelemetries(limit: 500, nextToken: $nextToken) {
            items {
                id
                email
                platformsSeen
                twaActiveDates
                allActiveDates
                firstTwaOpenAt
                lastTwaOpenAt
                lastSeenAt
                lastPlatform
                surveysSubmittedCount
                twaSurveysSubmittedCount
                lastSurveySubmittedAt
            }
            nextToken
        }
    }
`;

const GET_CONFIG_QUERY = /* GraphQL */ `
    query GetEstebianPlayConfig($id: String!) {
        getEstebianPlayConfig(id: $id) {
            id
            testingStartDate
            targetDemoSurveyId
            releaseVersion
            packageName
        }
    }
`;

const CREATE_TESTER_MUTATION = /* GraphQL */ `
    mutation CreateEstebianPlayTester($input: CreateEstebianPlayTesterInput!) {
        createEstebianPlayTester(input: $input) {
            id
            email
            name
            testerToken
            track
            addedToPlayConsole
            manualInstallVerified
            feedbackNotes
            createdAt
        }
    }
`;

const UPDATE_TESTER_MUTATION = /* GraphQL */ `
    mutation UpdateEstebianPlayTester($input: UpdateEstebianPlayTesterInput!) {
        updateEstebianPlayTester(input: $input) {
            id
        }
    }
`;

const DELETE_TESTER_MUTATION = /* GraphQL */ `
    mutation DeleteEstebianPlayTester($input: DeleteEstebianPlayTesterInput!) {
        deleteEstebianPlayTester(input: $input) {
            id
        }
    }
`;

const CREATE_CONFIG_MUTATION = /* GraphQL */ `
    mutation CreateEstebianPlayConfig($input: CreateEstebianPlayConfigInput!) {
        createEstebianPlayConfig(input: $input) {
            id
        }
    }
`;

const UPDATE_CONFIG_MUTATION = /* GraphQL */ `
    mutation UpdateEstebianPlayConfig($input: UpdateEstebianPlayConfigInput!) {
        updateEstebianPlayConfig(input: $input) {
            id
        }
    }
`;

function isMissingSchemaError(err: any): boolean {
    const msg = JSON.stringify(err?.errors || err?.message || err || '');
    return (
        msg.includes('FieldUndefined') ||
        msg.includes('Validation error') ||
        msg.includes('Cannot query field') ||
        msg.includes('Unknown type')
    );
}

function normalizeTester(raw: any): PlayTesterRecord {
    return {
        id: raw.id,
        email: (raw.email || '').trim().toLowerCase(),
        name: raw.name || '',
        testerToken: raw.testerToken || generateTesterToken(raw.email),
        track: raw.track === 'web_reviewer' ? 'web_reviewer' : 'android_closed',
        addedToPlayConsole: Boolean(raw.addedToPlayConsole),
        manualInstallVerified: Boolean(raw.manualInstallVerified),
        platformsSeen: Array.isArray(raw.platformsSeen) ? raw.platformsSeen.filter(Boolean) : [],
        twaActiveDates: Array.isArray(raw.twaActiveDates) ? raw.twaActiveDates.filter(Boolean) : [],
        allActiveDates: Array.isArray(raw.allActiveDates) ? raw.allActiveDates.filter(Boolean) : [],
        firstTwaOpenAt: raw.firstTwaOpenAt || null,
        lastTwaOpenAt: raw.lastTwaOpenAt || null,
        lastSeenAt: raw.lastSeenAt || null,
        lastPlatform: raw.lastPlatform || null,
        surveysSubmittedCount: Number(raw.surveysSubmittedCount) || 0,
        twaSurveysSubmittedCount: Number(raw.twaSurveysSubmittedCount) || 0,
        lastSurveySubmittedAt: raw.lastSurveySubmittedAt || null,
        lastSurveyId: raw.lastSurveyId || null,
        feedbackNotes: raw.feedbackNotes || '',
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
    };
}

export async function loadPlayStoreWorkspace(): Promise<PlayStoreWorkspaceSnapshot> {
    const client = getTrackerClient();

    try {
        // Paginate testers
        const testers: PlayTesterRecord[] = [];
        let nextToken: string | null = null;
        do {
            const res: any = await client.graphql({
                query: LIST_TESTERS_QUERY,
                variables: { nextToken },
                authMode: 'userPool',
            });
            const conn = res?.data?.listEstebianPlayTesters;
            for (const item of conn?.items || []) {
                if (item) testers.push(normalizeTester(item));
            }
            nextToken = conn?.nextToken || null;
        } while (nextToken);

        // Paginate user telemetry
        const userTelemetry: UserAppTelemetryRecord[] = [];
        let telNext: string | null = null;
        do {
            const res: any = await client.graphql({
                query: LIST_TELEMETRIES_QUERY,
                variables: { nextToken: telNext },
                authMode: 'userPool',
            });
            const conn = res?.data?.listEstebianAppTelemetries;
            for (const item of conn?.items || []) {
                if (item) {
                    userTelemetry.push({
                        id: item.id,
                        email: item.email || null,
                        platformsSeen: Array.isArray(item.platformsSeen)
                            ? item.platformsSeen.filter(Boolean)
                            : [],
                        twaActiveDates: Array.isArray(item.twaActiveDates)
                            ? item.twaActiveDates.filter(Boolean)
                            : [],
                        allActiveDates: Array.isArray(item.allActiveDates)
                            ? item.allActiveDates.filter(Boolean)
                            : [],
                        firstTwaOpenAt: item.firstTwaOpenAt || null,
                        lastTwaOpenAt: item.lastTwaOpenAt || null,
                        lastSeenAt: item.lastSeenAt || null,
                        lastPlatform: item.lastPlatform || null,
                        surveysSubmittedCount: Number(item.surveysSubmittedCount) || 0,
                        twaSurveysSubmittedCount: Number(item.twaSurveysSubmittedCount) || 0,
                        lastSurveySubmittedAt: item.lastSurveySubmittedAt || null,
                    });
                }
            }
            telNext = conn?.nextToken || null;
        } while (telNext);

        // Load singleton config
        const cfgRes: any = await client.graphql({
            query: GET_CONFIG_QUERY,
            variables: { id: 'PLAY_LAUNCH_CONFIG' },
            authMode: 'userPool',
        });
        const cloudCfg = cfgRes?.data?.getEstebianPlayConfig;
        const config: PlayLaunchConfig = {
            ...getDefaultConfig(),
            ...(cloudCfg || {}),
        };

        return {
            testers,
            userTelemetry,
            config,
            storageMode: 'cloud',
        };
    } catch (err) {
        if (isMissingSchemaError(err)) {
            return {
                testers: readLocalTesters(),
                userTelemetry: readLocalTelemetry(),
                config: readLocalConfig(),
                storageMode: 'local_preview',
            };
        }
        throw err;
    }
}

export async function createPlayTester(
    input: {
        name: string;
        email: string;
        track: TesterTrack;
        addedToPlayConsole?: boolean;
        feedbackNotes?: string;
    },
    storageMode: 'cloud' | 'local_preview'
): Promise<void> {
    const cleanEmail = input.email.trim().toLowerCase();
    const cleanName = input.name.trim() || cleanEmail.split('@')[0];
    const token = generateTesterToken(cleanEmail);

    if (storageMode === 'local_preview') {
        const list = readLocalTesters();
        if (list.some((t) => t.email === cleanEmail)) {
            throw new Error('Tester email already exists in the list.');
        }
        list.push({
            id: crypto.randomUUID(),
            email: cleanEmail,
            name: cleanName,
            testerToken: token,
            track: input.track,
            addedToPlayConsole: input.addedToPlayConsole ?? true,
            manualInstallVerified: false,
            platformsSeen: [],
            twaActiveDates: [],
            allActiveDates: [],
            surveysSubmittedCount: 0,
            twaSurveysSubmittedCount: 0,
            feedbackNotes: input.feedbackNotes || '',
            createdAt: new Date().toISOString(),
        });
        writeLocalTesters(list);
        return;
    }

    const client = getTrackerClient();
    await client.graphql({
        query: CREATE_TESTER_MUTATION,
        variables: {
            input: {
                email: cleanEmail,
                name: cleanName,
                testerToken: token,
                track: input.track,
                addedToPlayConsole: input.addedToPlayConsole ?? true,
                manualInstallVerified: false,
                platformsSeen: [],
                twaActiveDates: [],
                allActiveDates: [],
                surveysSubmittedCount: 0,
                twaSurveysSubmittedCount: 0,
                feedbackNotes: input.feedbackNotes || '',
            },
        },
        authMode: 'userPool',
    });
}

export async function updatePlayTester(
    id: string,
    updates: Partial<
        Pick<
            PlayTesterRecord,
            | 'name'
            | 'email'
            | 'track'
            | 'addedToPlayConsole'
            | 'manualInstallVerified'
            | 'feedbackNotes'
        >
    >,
    storageMode: 'cloud' | 'local_preview'
): Promise<void> {
    if (storageMode === 'local_preview') {
        const list = readLocalTesters().map((t) =>
            t.id === id
                ? {
                      ...t,
                      ...updates,
                      email: updates.email ? updates.email.trim().toLowerCase() : t.email,
                      updatedAt: new Date().toISOString(),
                  }
                : t
        );
        writeLocalTesters(list);
        return;
    }

    const client = getTrackerClient();
    await client.graphql({
        query: UPDATE_TESTER_MUTATION,
        variables: {
            input: {
                id,
                ...updates,
                ...(updates.email ? { email: updates.email.trim().toLowerCase() } : {}),
            },
        },
        authMode: 'userPool',
    });
}

export async function deletePlayTester(
    id: string,
    storageMode: 'cloud' | 'local_preview'
): Promise<void> {
    if (storageMode === 'local_preview') {
        writeLocalTesters(readLocalTesters().filter((t) => t.id !== id));
        return;
    }

    const client = getTrackerClient();
    await client.graphql({
        query: DELETE_TESTER_MUTATION,
        variables: { input: { id } },
        authMode: 'userPool',
    });
}

export async function seedPlaybookRoster(
    existingTesters: PlayTesterRecord[],
    storageMode: 'cloud' | 'local_preview'
): Promise<number> {
    const existingEmails = new Set(existingTesters.map((t) => t.email.trim().toLowerCase()));
    const missing = PLAYBOOK_SEED_TESTERS.filter(
        (seed) => !existingEmails.has(seed.email.trim().toLowerCase())
    );

    for (const seed of missing) {
        await createPlayTester(seed, storageMode);
    }
    return missing.length;
}

export async function savePlayLaunchConfig(
    config: PlayLaunchConfig,
    storageMode: 'cloud' | 'local_preview'
): Promise<void> {
    if (storageMode === 'local_preview') {
        writeLocalConfig(config);
        return;
    }

    const client = getTrackerClient();
    const existingRes: any = await client.graphql({
        query: GET_CONFIG_QUERY,
        variables: { id: 'PLAY_LAUNCH_CONFIG' },
        authMode: 'userPool',
    });

    const payload = {
        id: 'PLAY_LAUNCH_CONFIG',
        testingStartDate: config.testingStartDate,
        targetDemoSurveyId: config.targetDemoSurveyId,
        releaseVersion: config.releaseVersion,
        packageName: config.packageName,
    };

    if (existingRes?.data?.getEstebianPlayConfig) {
        await client.graphql({
            query: UPDATE_CONFIG_MUTATION,
            variables: { input: payload },
            authMode: 'userPool',
        });
    } else {
        await client.graphql({
            query: CREATE_CONFIG_MUTATION,
            variables: { input: payload },
            authMode: 'userPool',
        });
    }
}

/* ============================================================================
 * OUTREACH & WHATSAPP MESSAGE BUILDERS
 * ========================================================================== */

export function buildTesterTrackedSurveyUrl(
    demoSurveyId: string,
    testerToken: string
): string {
    const sid = (demoSurveyId || PLAY_STORE_CONSTANTS.DEFAULT_DEMO_SURVEY_ID).trim();
    return `${PLAY_STORE_CONSTANTS.PRODUCTION_ORIGIN}/respond/${encodeURIComponent(sid)}?t=${encodeURIComponent(testerToken)}`;
}

export function buildTesterWhatsAppMessage(
    template: 'recruit' | 'day0_install' | 'checkin',
    tester: PlayTesterRecord,
    demoSurveyId: string
): string {
    const firstName = tester.name.split(' ')[0] || '';
    const trackedSurveyUrl = buildTesterTrackedSurveyUrl(demoSurveyId, tester.testerToken);

    if (template === 'recruit') {
        return [
            `السلام عليكم ${firstName} 🌟`,
            `أجهز حالياً لإطلاق تطبيقي الجديد "استبيان" (منصة للاستبيانات والمقاييس النفسية) على Google Play، وجوجل يشترط تجربة التطبيق من ١٢ مستخدم أندرويد لمدة ١٤ يوماً قبل النشر العام.`,
            `ممكن ترسل لي إيميل الـ Gmail المفتوح على متجر Google Play في موبايلك لإضافتك في قائمة المختبرين؟ 🙏`,
        ].join('\n');
    }

    if (template === 'day0_install') {
        return [
            `شكراً جداً يا ${firstName} لمساعدتك في تجربة تطبيق "استبيان"! 🚀`,
            `تم تفعيل إيميلك (${tester.email})، خطوات التثبيت والتجربة لن تأخذ دقيقتين:`,
            ``,
            `1️⃣ افتح هذا الرابط من موبايلك (بنفس إيميل الجيميل) واضغط "Become a tester" ثم حمّل التطبيق من Google Play:`,
            PLAY_STORE_CONSTANTS.OPT_IN_URL,
            ``,
            `2️⃣ بعد تثبيت التطبيق، اضغط على رابط الاستبيان التجريبي الخاص بك (سيفتح معك مباشرة داخل التطبيق) وأجب عليه بأي إجابات تجريبية:`,
            trackedSurveyUrl,
            ``,
            `3️⃣ اضغط "الرئيسية" داخل التطبيق، وسجل دخولك أو تصفح "مكتبة المقاييس" لمدة نصف دقيقة.`,
            ``,
            `⚠️ مهم جداً: يُرجى إبقاء التطبيق مثبتاً على الموبايل وعدم حذفه لمدة ١٤ يوماً حتى يعتمد جوجل التجربة 🙏 وأرسل لي أي ملاحظة تلاحظها!`,
        ].join('\n');
    }

    return [
        `مساء الخير ${firstName} 🌟`,
        `تذكير سريع بخصوص تطبيق "استبيان": ياريت تفتح التطبيق من الموبايل لمدة نصف دقيقة اليوم وتتصفح أي صفحة (لأن جوجل يسجل الاستخدام المستمر خلال الـ ١٤ يوماً)، أو عبر الرابط المباشر:`,
        trackedSurveyUrl,
        `ولو عندك أي ملاحظة بسيطة على التصميم أو الاستخدام قل لي عليها لأطبقها في التحديث القادم 🙏`,
    ].join('\n');
}
