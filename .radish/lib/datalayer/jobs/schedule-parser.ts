/**
 * ═══════════════════════════════════════════════════════════
 * 🌱 RADISH CLI - AUTO-GENERATED CODE
 * ═══════════════════════════════════════════════════════════
 *
 * Generator:  Radish CLI v0.33.1
 * Blueprint:  blueprints/ladybug.types.json
 * Spec:       v1
 * Package:    @generated/datalayer
 *
 * ⚠️  DO NOT EDIT
 * Changes will be overwritten on next generation.
 *
 * Regenerate: radish-cli create datalayer .
 * Docs:       https://radish-cli.dev
 * ═══════════════════════════════════════════════════════════
 */

/**
 * Simple schedule parser for cron expressions and intervals
 */
/**
 * Get date components in a specific timezone using Intl.DateTimeFormat
 */
function getDatePartsInTimezone(date: Date, timezone: string): {
  minute: number;
  hour: number;
  day: number;
  month: number;
  dayOfWeek: number;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
    weekday: 'short'
});
  const parts = formatter.formatToParts(date);
  const get = (type: string) => {
    const part = parts.find(p => p.type === type);
    return part ? parseInt(part.value, 10) : 0;
};
  const weekdayStr = parts.find(p => p.type === 'weekday')?.value || 'Sun';
  const weekdayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    minute: get('minute'),
    hour: get('hour') === 24 ? 0 : get('hour'), // midnight can be 24
    day: get('day'),
    month: get('month'),
    dayOfWeek: weekdayMap[weekdayStr] ?? 0
};
}
/**
 * Parse interval string (e.g., "5m", "1h", "30s") to milliseconds
 */
export function parseInterval(interval: string): number {
  const match = interval.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid interval format: ${interval}. Use format like "5m", "1h", "30s"`);
}
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers: Record<string, number> = {
    s: 1000,           // seconds
    m: 60 * 1000,      // minutes
    h: 60 * 60 * 1000, // hours
    d: 24 * 60 * 60 * 1000 // days
};
  return value * multipliers[unit];
}
/**
 * Calculate next run time for an interval-based schedule
 */
export function getNextRunTimeForInterval(interval: string, lastRun?: Date): Date {
  const ms = parseInterval(interval);
  const now = new Date();
  if (!lastRun) {
    return now; // Run immediately if never run before
}
  const nextRun = new Date(lastRun.getTime() + ms);
  return nextRun < now ? now : nextRun;
}
/**
 * Simple cron parser - supports standard 5-field cron expressions
 * Format: minute hour day month dayOfWeek
 * Example: "0 2 * * *" = 2am daily
 * Example: "* /5 * * * *" = every 5 minutes (note: remove space after *)
 */
export function parseCronExpression(cron: string): {
  minute: number[];
  hour: number[];
  day: number[];
  month: number[];
  dayOfWeek: number[];
} {
  const parts = cron.trim().split(/\s+/);
  if (parts.length !== 5) {
    throw new Error(`Invalid cron expression: ${cron}. Must have 5 fields: minute hour day month dayOfWeek`);
}
  return {
    minute: parseCronField(parts[0], 0, 59),
    hour: parseCronField(parts[1], 0, 23),
    day: parseCronField(parts[2], 1, 31),
    month: parseCronField(parts[3], 1, 12),
    dayOfWeek: parseCronField(parts[4], 0, 6)
};
}
function parseCronField(field: string, min: number, max: number): number[] {
  // Wildcard
  if (field === '*') {
    return range(min, max);
}
  // Step values (e.g., */5)
  if (field.startsWith('*/')) {
    const step = parseInt(field.slice(2), 10);
    const values: number[] = [];
    for (let i = min; i <= max; i += step) {
      values.push(i);
}
    return values;
}
  // Range (e.g., 1-5)
  if (field.includes('-')) {
    const [start, end] = field.split('-').map(s => parseInt(s, 10));
    return range(start, end);
}
  // List (e.g., 1,3,5)
  if (field.includes(',')) {
    return field.split(',').map(s => parseInt(s.trim(), 10));
}
  // Single value
  return [parseInt(field, 10)];
}
function range(start: number, end: number): number[] {
  const result: number[] = [];
  for (let i = start; i <= end; i++) {
    result.push(i);
}
  return result;
}
/**
 * Calculate next run time for a cron-based schedule
 * When timezone is provided, the cron expression is evaluated in that timezone.
 * The returned Date is always in UTC (as all JS Dates are).
 */
export function getNextRunTimeForCron(cron: string, fromDate: Date = new Date(), timezone: string = 'UTC'): Date {
  const parsed = parseCronExpression(cron);
  const current = new Date(fromDate);
  // Start from next minute
  current.setSeconds(0);
  current.setMilliseconds(0);
  current.setMinutes(current.getMinutes() + 1);
  // Try up to 4 years into the future (safety limit)
  const maxIterations = 4 * 365 * 24 * 60; // 4 years in minutes
  let iterations = 0;
  while (iterations < maxIterations) {
    iterations++;
    // Get time components in the job's timezone
    const parts = getDatePartsInTimezone(current, timezone);
    if (
      parsed.minute.includes(parts.minute) &&
      parsed.hour.includes(parts.hour) &&
      parsed.day.includes(parts.day) &&
      parsed.month.includes(parts.month) &&
      parsed.dayOfWeek.includes(parts.dayOfWeek)
    ) {
      return current;
}
    // Move to next minute
    current.setMinutes(current.getMinutes() + 1);
}
  throw new Error(`Could not calculate next run time for cron: ${cron}`);
}
/**
 * Check if it's time to run a job based on its schedule
 */
export function shouldRunNow(scheduleType: 'cron' | 'interval', schedule: string, lastRun: Date | null, nextRun: Date | null): boolean {
  const now = new Date();
  if (!nextRun) {
    return true; // Never run before, should run now
}
  return now >= nextRun;
}
/**
 * Calculate the next run time based on schedule type
 */
export function calculateNextRunTime(scheduleType: 'cron' | 'interval', schedule: string, lastRun?: Date, timezone: string = 'UTC'): Date {
  if (scheduleType === 'interval') {
    return getNextRunTimeForInterval(schedule, lastRun);
} else {
    return getNextRunTimeForCron(schedule, lastRun || new Date(), timezone);
}
}
/**
 * Calculate the next run time from multiple schedules (takes the earliest)
 */
export function calculateNextRunTimeFromSchedules(
  scheduleType: 'cron' | 'interval',
    schedules: string[],
    lastRun?: Date,
    timezone: string = 'UTC'
): Date {
  if (!schedules || schedules.length === 0) {
    throw new Error('No schedules provided');
}
  // Calculate next run time for each schedule
  const nextRuns = schedules.map(schedule =>
    calculateNextRunTime(scheduleType, schedule, lastRun, timezone)
  );
  // Return the earliest next run time
  return new Date(Math.min(...nextRuns.map(d => d.getTime())));
}