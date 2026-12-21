// @flow
import React from 'react';
import type {Node} from 'react';
import styles from './card.scss';

// A white panel with a title, the building block of the detail views.
export function Card({action, children, title, flush = false}: {action?: Node, children: Node, flush?: boolean, title?: string}) {
    return (
        <section className={styles.card}>
            {title &&
                <header className={styles.header}>
                    <h2 className={styles.title}>{title}</h2>
                    {action}
                </header>
            }
            <div className={flush ? styles.flush : styles.body}>{children}</div>
        </section>
    );
}

// Label and value pairs, one under the other; an empty value shows a dash.
export function Facts({children}: {children: Node}) {
    return <dl className={styles.facts}>{children}</dl>;
}

export function Fact({children, label}: {children?: Node, label: string}) {
    const empty = children === null || children === undefined || children === '' || children === false;

    return (
        <div className={styles.fact}>
            <dt>{label}</dt>
            <dd className={empty ? styles.muted : undefined}>{empty ? '—' : children}</dd>
        </div>
    );
}

export function Empty({children}: {children: Node}) {
    return <p className={styles.empty}>{children}</p>;
}

const TONES = {
    danger: styles.stateFailed,
    info: styles.stateTaken,
    neutral: '',
    success: styles.stateResolved,
    warning: styles.stateRequested,
};

export function Badge({children, tone = 'neutral'}: {children: Node, tone?: $Keys<typeof TONES>}) {
    return <span className={`${styles.state} ${TONES[tone]}`}>{children}</span>;
}

const STATE_TONES = {failed: 'danger', requested: 'warning', resolved: 'success', taken: 'info'};

export function StateBadge({children, state}: {children: Node, state: string}) {
    return <Badge tone={STATE_TONES[state] || 'neutral'}>{children}</Badge>;
}

export function CardAction({children, onClick}: {children: Node, onClick: () => void}) {
    return <button className={styles.action} onClick={onClick} type="button">{children}</button>;
}
