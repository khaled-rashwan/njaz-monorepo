import { defineFunction } from '@aws-amplify/backend';

export const recordAppTelemetry = defineFunction({
    name: 'recordAppTelemetry',
    entry: './handler.ts',
    timeoutSeconds: 15,
    memoryMB: 256,
    resourceGroupName: 'data',
});
