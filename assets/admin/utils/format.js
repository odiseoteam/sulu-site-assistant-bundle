// @flow
import {translate} from 'sulu-admin-bundle/utils';

export function formatDate(value: ?string): ?string {
    return value ? new Date(value).toLocaleString() : null;
}

export function formatDay(value: string): string {
    return new Date(value).toLocaleDateString(undefined, {day: 'numeric', month: 'long', weekday: 'long', year: 'numeric'});
}

export function formatTime(value: string): string {
    return new Date(value).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'});
}

export function formatNumber(value: number): string {
    return value.toLocaleString();
}

export function formatUsd(value: number, digits: number = 2): string {
    return `US$ ${value.toFixed(digits)}`;
}

export function formatPercent(value: number): string {
    return `${Math.round(value * 100)}%`;
}

// `odiseo_site_assistant.<group>.<key>` when it is translated, else the key made readable.
export function label(group: string, key: ?string): string {
    if (!key) {
        return '—';
    }
    const id = `odiseo_site_assistant.${group}.${key}`;
    const text = translate(id);

    return text === id ? key.replace(/[_-]/g, ' ') : text;
}
