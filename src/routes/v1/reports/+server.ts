// Report API v1 (spec §5). Authenticated by a client key; see $lib/server/report/intake.ts.
import type { RequestHandler } from './$types';
import { preflight, receiveReport } from '$lib/server/report/intake';

export const POST: RequestHandler = (event) => receiveReport(event, 'v1');
export const OPTIONS: RequestHandler = (event) => preflight(event);
