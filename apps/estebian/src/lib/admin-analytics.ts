import { generateClient } from 'aws-amplify/data';
import type { Schema } from '@njaz/shared-backend';
import { Scale, Survey, SurveyResponse, Report } from './types';

let adminClientCache: any = null;

function getAdminClient() {
    if (!adminClientCache) {
        adminClientCache = generateClient<Schema>();
    }
    return adminClientCache;
}

export interface CognitoPlatformUser {
    id: string;
    username: string;
    sub?: string;
    email: string;
    status: string;
    enabled: boolean;
    createdAt: string;
    lastModifiedAt?: string | null;
    groups: string[];
}

export interface AdminScaleRecord extends Scale {
    owner?: string | null;
    ownerEmail?: string;
    ownerUserId?: string;
}

export interface AdminSurveyRecord extends Survey {
    owner?: string | null;
    ownerEmail?: string;
    ownerUserId?: string;
    responseCount: number;
}

export interface AdminResponseRecord extends SurveyResponse {
    surveyOwner?: string | null;
    createdAt?: string;
}

export interface AdminReportRecord extends Report {
    owner?: string | null;
    ownerEmail?: string;
    ownerUserId?: string;
    updatedAt?: string;
}

export type UserEstebianSegment =
    | 'estebian_active'
    | 'other_njaz_apps'
    | 'registered_idle';

export interface UserEstebianActivityProfile {
    user: CognitoPlatformUser;
    segment: UserEstebianSegment;
    appTags: string[];
    hasEstebianGroup: boolean;
    isAdmin: boolean;
    counts: {
        scales: number;
        publicScales: number;
        surveys: number;
        publishedSurveys: number;
        responsesCollected: number;
        reports: number;
        completedReports: number;
        totalArtifacts: number; // scales + surveys + reports
    };
    items: {
        scales: AdminScaleRecord[];
        surveys: AdminSurveyRecord[];
        reports: AdminReportRecord[];
    };
    lastActivityAt: string | null;
}

export interface AdminSystemSnapshot {
    scales: AdminScaleRecord[];
    surveys: AdminSurveyRecord[];
    responses: AdminResponseRecord[];
    reports: AdminReportRecord[];
    users: CognitoPlatformUser[];
    userProfiles: UserEstebianActivityProfile[];
    usersError: string | null;
}

function parseJsonDeep(val: any): any {
    let current = val;
    while (typeof current === 'string') {
        try {
            const parsed = JSON.parse(current);
            if (parsed === current) break;
            current = parsed;
        } catch {
            break;
        }
    }
    return current;
}

function parseArrayField<T = any>(val: any): T[] {
    const parsed = parseJsonDeep(val);
    return Array.isArray(parsed) ? parsed : [];
}

function parseObjectField(val: any): Record<string, any> {
    const parsed = parseJsonDeep(val);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
}

const LIST_SCALES_ADMIN_QUERY = /* GraphQL */ `
    query ListEstebianScalesAdmin($nextToken: String) {
        listEstebianScales(limit: 500, nextToken: $nextToken) {
            items {
                id
                language
                title
                description
                isPublic
                dimensions
                statements
                options
                owner
                createdAt
                updatedAt
            }
            nextToken
        }
    }
`;

const LIST_SURVEYS_ADMIN_QUERY = /* GraphQL */ `
    query ListEstebianSurveysAdmin($nextToken: String) {
        listEstebianSurveys(limit: 500, nextToken: $nextToken) {
            items {
                id
                language
                title
                introduction
                isPublished
                publishedUrl
                demographics
                scaleIds
                owner
                createdAt
                updatedAt
            }
            nextToken
        }
    }
`;

const LIST_RESPONSES_ADMIN_QUERY = /* GraphQL */ `
    query ListEstebianResponsesAdmin($nextToken: String) {
        listEstebianResponses(limit: 1000, nextToken: $nextToken) {
            items {
                id
                surveyId
                surveyOwner
                submittedAt
                demographics
                createdAt
            }
            nextToken
        }
    }
`;

const LIST_REPORTS_ADMIN_QUERY = /* GraphQL */ `
    query ListEstebianReportsAdmin($nextToken: String) {
        listEstebianReports(limit: 500, nextToken: $nextToken) {
            items {
                id
                surveyId
                type
                status
                pdfS3Key
                isPaid
                paymentAmount
                paymentCurrency
                owner
                createdAt
                updatedAt
            }
            nextToken
        }
    }
`;

async function fetchAllPages<T>(query: string, listKey: string): Promise<T[]> {
    const client = getAdminClient();
    const allItems: T[] = [];
    let nextToken: string | null = null;

    do {
        const res: any = await client.graphql({
            query,
            variables: { nextToken },
            authMode: 'userPool',
        });

        const connection = res?.data?.[listKey];
        const pageItems = connection?.items || [];
        for (const item of pageItems) {
            if (item) allItems.push(item);
        }
        nextToken = connection?.nextToken || null;
    } while (nextToken);

    return allItems;
}

/**
 * Extracts candidate user identifiers from an Amplify Gen 2 `owner` string.
 * Amplify Gen 2 stores owner as `"<sub>::<username>"`, `"<sub>"`, or `"<username>"`.
 */
function extractOwnerTokens(rawOwner?: string | null): string[] {
    if (!rawOwner || typeof rawOwner !== 'string') return [];
    const trimmed = rawOwner.trim();
    if (!trimmed) return [];
    const parts = trimmed.split('::').map((p) => p.trim()).filter(Boolean);
    return Array.from(new Set([trimmed, ...parts]));
}

const GROUP_TO_APP_LABEL: Record<string, string> = {
    'admins': 'Admin',
    'estebian-access': 'Estebian',
    'scholar-access': 'Scholar',
    'devplatform-access': 'Dev',
    'pid-access': 'Industrial PID',
    'interior-access': 'Interior',
    'engineers': 'Engineers',
    'clients': 'Clients',
};

const OTHER_APP_GROUPS = [
    'scholar-access',
    'devplatform-access',
    'pid-access',
    'interior-access',
];

export async function fetchAdminSystemSnapshot(): Promise<AdminSystemSnapshot> {
    const client = getAdminClient();

    // 1. Fetch all Estebian tables across all pages in parallel, plus Cognito users
    const [rawScales, rawSurveys, rawResponses, rawReports, usersResult] = await Promise.all([
        fetchAllPages<any>(LIST_SCALES_ADMIN_QUERY, 'listEstebianScales'),
        fetchAllPages<any>(LIST_SURVEYS_ADMIN_QUERY, 'listEstebianSurveys'),
        fetchAllPages<any>(LIST_RESPONSES_ADMIN_QUERY, 'listEstebianResponses'),
        fetchAllPages<any>(LIST_REPORTS_ADMIN_QUERY, 'listEstebianReports'),
        (async (): Promise<{ users: CognitoPlatformUser[]; error: string | null }> => {
            try {
                const { data, errors } = await client.queries.listUsers();
                if (errors?.length) {
                    return {
                        users: [],
                        error: errors.map((e: any) => e.message).join('; '),
                    };
                }
                const parsed = parseJsonDeep(data);
                const rawList = Array.isArray(parsed?.users) ? parsed.users : [];
                const normalizedUsers: CognitoPlatformUser[] = rawList.map((u: any) => ({
                    id: u.id || u.username,
                    username: u.username || u.id,
                    sub: u.sub || undefined,
                    email: u.email || '',
                    status: u.status || 'UNKNOWN',
                    enabled: u.enabled !== false,
                    createdAt: u.createdAt || new Date().toISOString(),
                    lastModifiedAt: u.lastModifiedAt || null,
                    groups: parseArrayField<string>(u.groups),
                }));
                return { users: normalizedUsers, error: null };
            } catch (err: any) {
                return {
                    users: [],
                    error: err?.message || 'Failed to list Cognito users',
                };
            }
        })(),
    ]);

    const users = usersResult.users;

    // 2. Build multi-key lookup from identifier (sub / username / email) -> user.id
    const tokenToUserId = new Map<string, string>();
    const userById = new Map<string, CognitoPlatformUser>();

    for (const u of users) {
        userById.set(u.id, u);
        const keys = [u.id, u.username, u.sub, u.email].filter(Boolean) as string[];
        for (const k of keys) {
            tokenToUserId.set(k, u.id);
            tokenToUserId.set(k.toLowerCase(), u.id);
        }
    }

    // Bridge `sub::username` pairs observed in AppSync owner fields (handles admin-created users whose username !== sub)
    const allOwnerStrings = [
        ...rawScales.map((s) => s.owner),
        ...rawSurveys.map((s) => s.owner),
        ...rawReports.map((r) => r.owner),
        ...rawResponses.map((r) => r.surveyOwner),
    ];

    for (const ownerStr of allOwnerStrings) {
        if (typeof ownerStr === 'string' && ownerStr.includes('::')) {
            const [subPart, usernamePart] = ownerStr.split('::').map((p) => p.trim());
            const matchedId =
                (subPart && (tokenToUserId.get(subPart) || tokenToUserId.get(subPart.toLowerCase()))) ||
                (usernamePart && (tokenToUserId.get(usernamePart) || tokenToUserId.get(usernamePart.toLowerCase())));
            if (matchedId) {
                if (subPart) {
                    tokenToUserId.set(subPart, matchedId);
                    tokenToUserId.set(subPart.toLowerCase(), matchedId);
                }
                if (usernamePart) {
                    tokenToUserId.set(usernamePart, matchedId);
                    tokenToUserId.set(usernamePart.toLowerCase(), matchedId);
                }
            }
        }
    }

    const resolveOwnerUser = (rawOwner?: string | null): CognitoPlatformUser | undefined => {
        const tokens = extractOwnerTokens(rawOwner);
        for (const tok of tokens) {
            const uid = tokenToUserId.get(tok) || tokenToUserId.get(tok.toLowerCase());
            if (uid && userById.has(uid)) {
                return userById.get(uid);
            }
        }
        return undefined;
    };

    const formatOwnerFallback = (rawOwner?: string | null): string => {
        if (!rawOwner) return '—';
        if (rawOwner.includes('::')) {
            const [, rhs] = rawOwner.split('::');
            return rhs || rawOwner;
        }
        return rawOwner.length > 16 ? `${rawOwner.slice(0, 8)}...` : rawOwner;
    };

    // 3. Count responses per survey first
    const responseCountBySurveyId = new Map<string, number>();
    const latestResponseAtBySurveyId = new Map<string, string>();

    const responses: AdminResponseRecord[] = rawResponses.map((r) => {
        const sid = r.surveyId;
        responseCountBySurveyId.set(sid, (responseCountBySurveyId.get(sid) || 0) + 1);
        const ts = r.submittedAt || r.createdAt || '';
        const prevTs = latestResponseAtBySurveyId.get(sid);
        if (ts && (!prevTs || ts > prevTs)) {
            latestResponseAtBySurveyId.set(sid, ts);
        }
        return {
            id: r.id,
            surveyId: r.surveyId,
            surveyOwner: r.surveyOwner || null,
            submittedAt: r.submittedAt || r.createdAt || '',
            createdAt: r.createdAt,
            demographics: parseObjectField(r.demographics),
            answers: {},
        };
    });

    // 4. Normalize Scales
    const scales: AdminScaleRecord[] = rawScales.map((s) => {
        const matchedUser = resolveOwnerUser(s.owner);
        return {
            id: s.id,
            language: s.language || 'ar',
            title: s.title || '',
            description: s.description || '',
            createdBy: s.owner || '',
            createdAt: s.createdAt || '',
            updatedAt: s.updatedAt || s.createdAt || '',
            isPublic: s.isPublic ?? true,
            dimensions: parseArrayField(s.dimensions),
            statements: parseArrayField(s.statements),
            options: parseArrayField(s.options),
            owner: s.owner || null,
            ownerUserId: matchedUser?.id,
            ownerEmail: matchedUser?.email || matchedUser?.username || formatOwnerFallback(s.owner),
        };
    });

    // 5. Normalize Surveys
    const surveyById = new Map<string, AdminSurveyRecord>();
    const surveys: AdminSurveyRecord[] = rawSurveys.map((s) => {
        const matchedUser = resolveOwnerUser(s.owner);
        const record: AdminSurveyRecord = {
            id: s.id,
            language: s.language || 'ar',
            title: s.title || '',
            introduction: s.introduction || '',
            createdBy: s.owner || '',
            createdAt: s.createdAt || '',
            updatedAt: s.updatedAt || s.createdAt || '',
            isPublished: Boolean(s.isPublished),
            publishedUrl: s.publishedUrl || undefined,
            demographics: parseArrayField(s.demographics),
            scaleIds: Array.isArray(s.scaleIds) ? s.scaleIds : [],
            owner: s.owner || null,
            ownerUserId: matchedUser?.id,
            ownerEmail: matchedUser?.email || matchedUser?.username || formatOwnerFallback(s.owner),
            responseCount: responseCountBySurveyId.get(s.id) || 0,
        };
        surveyById.set(s.id, record);
        return record;
    });

    // 6. Normalize Reports (falling back to parent survey's owner if report.owner wasn't directly matched)
    const reports: AdminReportRecord[] = rawReports.map((rp) => {
        const parentSurvey = surveyById.get(rp.surveyId);
        const matchedUser =
            resolveOwnerUser(rp.owner) ||
            (parentSurvey?.ownerUserId ? userById.get(parentSurvey.ownerUserId) : undefined);

        return {
            id: rp.id,
            surveyId: rp.surveyId,
            type: rp.type || 'comprehensive',
            status: rp.status || 'pending_payment',
            createdAt: rp.createdAt || '',
            updatedAt: rp.updatedAt || rp.createdAt || '',
            createdBy: rp.owner || parentSurvey?.owner || '',
            isPaid: Boolean(rp.isPaid),
            paymentAmount: rp.paymentAmount ?? undefined,
            paymentCurrency: rp.paymentCurrency ?? undefined,
            pdfS3Key: rp.pdfS3Key || undefined,
            data: null,
            owner: rp.owner || parentSurvey?.owner || null,
            ownerUserId: matchedUser?.id,
            ownerEmail:
                matchedUser?.email ||
                matchedUser?.username ||
                parentSurvey?.ownerEmail ||
                formatOwnerFallback(rp.owner),
        };
    });

    // 7. Group Estebian items per Cognito user
    const scalesByUser = new Map<string, AdminScaleRecord[]>();
    const surveysByUser = new Map<string, AdminSurveyRecord[]>();
    const reportsByUser = new Map<string, AdminReportRecord[]>();

    for (const sc of scales) {
        if (sc.ownerUserId) {
            const list = scalesByUser.get(sc.ownerUserId) || [];
            list.push(sc);
            scalesByUser.set(sc.ownerUserId, list);
        }
    }

    for (const sv of surveys) {
        if (sv.ownerUserId) {
            const list = surveysByUser.get(sv.ownerUserId) || [];
            list.push(sv);
            surveysByUser.set(sv.ownerUserId, list);
        }
    }

    for (const rp of reports) {
        if (rp.ownerUserId) {
            const list = reportsByUser.get(rp.ownerUserId) || [];
            list.push(rp);
            reportsByUser.set(rp.ownerUserId, list);
        }
    }

    const userProfiles: UserEstebianActivityProfile[] = users.map((u) => {
        const userScales = scalesByUser.get(u.id) || [];
        const userSurveys = surveysByUser.get(u.id) || [];
        const userReports = reportsByUser.get(u.id) || [];

        const responsesCollected = userSurveys.reduce((sum, sv) => sum + sv.responseCount, 0);
        const totalArtifacts = userScales.length + userSurveys.length + userReports.length;

        // Compute most recent Estebian timestamp across scales, surveys, responses on user's surveys, and reports
        const candidateDates: string[] = [];
        for (const sc of userScales) {
            if (sc.updatedAt) candidateDates.push(sc.updatedAt);
            else if (sc.createdAt) candidateDates.push(sc.createdAt);
        }
        for (const sv of userSurveys) {
            if (sv.updatedAt) candidateDates.push(sv.updatedAt);
            else if (sv.createdAt) candidateDates.push(sv.createdAt);
            const latestResp = latestResponseAtBySurveyId.get(sv.id);
            if (latestResp) candidateDates.push(latestResp);
        }
        for (const rp of userReports) {
            if (rp.updatedAt) candidateDates.push(rp.updatedAt);
            else if (rp.createdAt) candidateDates.push(rp.createdAt);
        }

        candidateDates.sort();
        const lastActivityAt =
            candidateDates.length > 0 ? candidateDates[candidateDates.length - 1] : null;

        const isAdmin = u.groups.includes('admins');
        const hasEstebianGroup = u.groups.includes('estebian-access') || isAdmin;
        const hasOtherAppGroup = u.groups.some((g) => OTHER_APP_GROUPS.includes(g));

        let segment: UserEstebianSegment;
        if (totalArtifacts > 0) {
            segment = 'estebian_active';
        } else if (hasOtherAppGroup && !u.groups.includes('estebian-access')) {
            segment = 'other_njaz_apps';
        } else {
            segment = 'registered_idle';
        }

        const appTags = Array.from(
            new Set(
                u.groups
                    .map((g) => GROUP_TO_APP_LABEL[g] || g)
                    .concat(totalArtifacts > 0 && !u.groups.includes('estebian-access') ? ['Estebian'] : [])
            )
        );

        return {
            user: u,
            segment,
            appTags,
            hasEstebianGroup: u.groups.includes('estebian-access'),
            isAdmin,
            counts: {
                scales: userScales.length,
                publicScales: userScales.filter((s) => s.isPublic).length,
                surveys: userSurveys.length,
                publishedSurveys: userSurveys.filter((s) => s.isPublished).length,
                responsesCollected,
                reports: userReports.length,
                completedReports: userReports.filter((r) => r.status === 'completed').length,
                totalArtifacts,
            },
            items: {
                scales: userScales,
                surveys: userSurveys,
                reports: userReports,
            },
            lastActivityAt,
        };
    });

    return {
        scales,
        surveys,
        responses,
        reports,
        users,
        userProfiles,
        usersError: usersResult.error,
    };
}

export async function toggleEstebianAccessGroup(
    username: string,
    currentlyHasGroup: boolean
): Promise<void> {
    const client = getAdminClient();
    const { errors } = await client.mutations.manageUserGroup({
        username,
        group: 'estebian-access',
        action: currentlyHasGroup ? 'remove' : 'add',
    });
    if (errors?.length) {
        throw new Error(errors.map((e: any) => e.message).join('; '));
    }
}
