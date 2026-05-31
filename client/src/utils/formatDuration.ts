import type { Duration } from '@verbatim/shared/game';

export const formatDurationShort = (duration: Duration) => {
    if (duration.minutes && duration.seconds) return `${duration.minutes}m ${duration.seconds}s`;
    if (duration.minutes) return `${duration.minutes}m`;
    return `${duration.seconds}s`;
};

export const formatDurationLong = (duration: Duration) => {
    const parts: string[] = [];
    if (duration.minutes) parts.push(`${duration.minutes} ${duration.minutes === 1 ? 'minute' : 'minutes'}`);
    if (duration.seconds) parts.push(`${duration.seconds} ${duration.seconds === 1 ? 'second' : 'seconds'}`);
    return parts.join(' ') || '0 seconds';
};
