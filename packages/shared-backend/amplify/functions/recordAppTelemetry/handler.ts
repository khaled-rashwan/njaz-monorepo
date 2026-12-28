import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
    DynamoDBDocumentClient,
    GetCommand,
    PutCommand,
    ScanCommand,
} from '@aws-sdk/lib-dynamodb';

const ddbClient = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(ddbClient, {
    marshallOptions: { removeUndefinedValues: true },
});

const ALLOWED_EVENTS = new Set(['app_open', 'survey_submitted']);
const ALLOWED_PLATFORMS = new Set([
    'android_twa',
    'android_browser',
    'ios_standalone',
    'mobile_web',
    'desktop_web',
]);

function mergeUniqueStrings(existing: unknown, addition?: string | null): string[] {
    const base = Array.isArray(existing)
        ? existing.filter((x): x is string => typeof x === 'string' && x.length > 0)
        : [];
    if (addition) {
        base.push(addition);
    }
    return Array.from(new Set(base)).sort();
}

export const handler = async (event: any) => {
    const args = event.arguments || {};
    const eventType: string = args.eventType || 'app_open';
    const platform: string = ALLOWED_PLATFORMS.has(args.platform) ? args.platform : 'desktop_web';

    if (!ALLOWED_EVENTS.has(eventType)) {
        throw new Error(`Invalid eventType: ${eventType}`);
    }

    const testerTable = process.env.ESTEBIAN_PLAY_TESTER_TABLE;
    const telemetryTable = process.env.ESTEBIAN_APP_TELEMETRY_TABLE;

    if (!testerTable || !telemetryTable) {
        throw new Error('Telemetry table environment variables are not configured');
    }

    const now = new Date().toISOString();
    const today = now.slice(0, 10); // YYYY-MM-DD
    const isTwa = platform === 'android_twa';
    const isSurveySubmit = eventType === 'survey_submitted';

    const identitySub: string | undefined = event.identity?.sub || event.identity?.username;
    const identityEmail: string | undefined = event.identity?.claims?.email;

    const resolvedUserId = (identitySub || args.userId || '').trim() || undefined;
    const resolvedEmail = (identityEmail || args.userEmail || '').trim().toLowerCase() || undefined;
    const testerToken = (args.testerToken || '').trim() || undefined;
    const surveyId = (args.surveyId || '').trim() || undefined;

    // 1. Match & update Closed Tester record(s) if testerToken or email matches
    if (testerToken || resolvedEmail) {
        const allTesters: any[] = [];
        let lastKey: Record<string, any> | undefined = undefined;

        do {
            const scanRes: any = await docClient.send(
                new ScanCommand({
                    TableName: testerTable,
                    ExclusiveStartKey: lastKey,
                })
            );
            allTesters.push(...(scanRes.Items || []));
            lastKey = scanRes.LastEvaluatedKey;
        } while (lastKey);

        const matchedTesters = allTesters.filter((item) => {
            const tokenMatch = testerToken && item.testerToken === testerToken;
            const emailMatch =
                resolvedEmail &&
                typeof item.email === 'string' &&
                item.email.trim().toLowerCase() === resolvedEmail;
            return Boolean(tokenMatch || emailMatch);
        });

        await Promise.all(
            matchedTesters.map(async (tester) => {
                const updatedTester = {
                    ...tester,
                    platformsSeen: mergeUniqueStrings(tester.platformsSeen, platform),
                    allActiveDates: mergeUniqueStrings(tester.allActiveDates, today),
                    twaActiveDates: isTwa
                        ? mergeUniqueStrings(tester.twaActiveDates, today)
                        : mergeUniqueStrings(tester.twaActiveDates, null),
                    firstTwaOpenAt: isTwa ? tester.firstTwaOpenAt || now : tester.firstTwaOpenAt,
                    lastTwaOpenAt: isTwa ? now : tester.lastTwaOpenAt,
                    lastSeenAt: now,
                    lastPlatform: platform,
                    surveysSubmittedCount:
                        (Number(tester.surveysSubmittedCount) || 0) + (isSurveySubmit ? 1 : 0),
                    twaSurveysSubmittedCount:
                        (Number(tester.twaSurveysSubmittedCount) || 0) +
                        (isSurveySubmit && isTwa ? 1 : 0),
                    lastSurveySubmittedAt: isSurveySubmit ? now : tester.lastSurveySubmittedAt,
                    lastSurveyId: isSurveySubmit && surveyId ? surveyId : tester.lastSurveyId,
                    updatedAt: now,
                    __typename: 'EstebianPlayTester',
                };

                await docClient.send(
                    new PutCommand({
                        TableName: testerTable,
                        Item: updatedTester,
                    })
                );
            })
        );
    }

    // 2. Upsert per-user App Telemetry record for any signed-in user
    if (resolvedUserId) {
        const existingRes = await docClient.send(
            new GetCommand({
                TableName: telemetryTable,
                Key: { id: resolvedUserId },
            })
        );
        const existing = existingRes.Item || {};

        const updatedTelemetry = {
            ...existing,
            id: resolvedUserId,
            email: resolvedEmail || existing.email || undefined,
            platformsSeen: mergeUniqueStrings(existing.platformsSeen, platform),
            allActiveDates: mergeUniqueStrings(existing.allActiveDates, today),
            twaActiveDates: isTwa
                ? mergeUniqueStrings(existing.twaActiveDates, today)
                : mergeUniqueStrings(existing.twaActiveDates, null),
            firstTwaOpenAt: isTwa ? existing.firstTwaOpenAt || now : existing.firstTwaOpenAt,
            lastTwaOpenAt: isTwa ? now : existing.lastTwaOpenAt,
            lastSeenAt: now,
            lastPlatform: platform,
            surveysSubmittedCount:
                (Number(existing.surveysSubmittedCount) || 0) + (isSurveySubmit ? 1 : 0),
            twaSurveysSubmittedCount:
                (Number(existing.twaSurveysSubmittedCount) || 0) +
                (isSurveySubmit && isTwa ? 1 : 0),
            lastSurveySubmittedAt: isSurveySubmit ? now : existing.lastSurveySubmittedAt,
            createdAt: existing.createdAt || now,
            updatedAt: now,
            __typename: 'EstebianAppTelemetry',
        };

        await docClient.send(
            new PutCommand({
                TableName: telemetryTable,
                Item: updatedTelemetry,
            })
        );
    }

    return { ok: true, recordedAt: now };
};
