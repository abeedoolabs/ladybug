// The Adventure Mesh relay's route, kept for installed iOS builds and bench tools: legacy
// request fields and the legacy response, 201 { ok, issue: <number>, url }.
import type { RequestHandler } from './$types';
import { receiveReport } from '$lib/server/report/intake';

export const POST: RequestHandler = (event) => receiveReport(event, 'legacy');
