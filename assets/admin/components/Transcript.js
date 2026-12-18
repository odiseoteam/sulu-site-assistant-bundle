// @flow
import React from 'react';
import {Icon} from 'sulu-admin-bundle/components';
import {translate} from 'sulu-admin-bundle/utils';
import {formatDay, formatTime, label} from '../utils/format';
import Markdown from './Markdown';
import styles from './transcript.scss';

type Page = {content_id: string, note: ?string, title: ?string, type: ?string, url: ?string};
type Tool = {name: string, pages: Array<Page>, path: ?string, query: ?string, summary: ?string, title: ?string, topic: ?string};
type Entry = {createdAt: string, role: string, text: ?string, tools: Array<Tool>};
type Turn = {createdAt: string, items: Array<{text?: string, tool?: Tool}>, role: string};

const TOOL_ICONS = {
    get_content: 'su-document',
    present_comparison: 'su-th-large',
    present_guide: 'su-align-justify',
    present_handoff: 'su-user',
    present_pages: 'su-th-large',
    request_handoff: 'su-user',
    search_content: 'su-search',
    search_knowledge: 'su-search',
};

// Consecutive messages of one side read as one turn: the model's steps and its reply together.
function turns(entries: Array<Entry>): Array<Turn> {
    const result = [];
    for (const entry of entries) {
        let turn = result[result.length - 1];
        if (!turn || turn.role !== entry.role) {
            turn = {createdAt: entry.createdAt, items: [], role: entry.role};
            result.push(turn);
        }
        for (const tool of entry.tools) {
            turn.items.push({tool});
        }
        if (entry.text) {
            turn.items.push({text: entry.text});
        }
    }

    return result;
}

export default function Transcript({entries}: {entries: Array<Entry>}) {
    if (entries.length === 0) {
        return <p className={styles.empty}>{translate('odiseo_site_assistant.no_messages')}</p>;
    }

    let day = null;
    // A case called again with the same summary (to set its path) shows the summary once.
    let lastSummary = null;
    const freshSummary = (tool: Tool): ?string => {
        if (tool.name !== 'request_handoff') {
            return null;
        }
        const fresh = tool.summary && tool.summary !== lastSummary ? tool.summary : null;
        lastSummary = tool.summary || lastSummary;

        return fresh;
    };

    return (
        <ol className={styles.transcript}>
            {turns(entries).map((turn, index) => {
                const turnDay = formatDay(turn.createdAt);
                const separator = turnDay !== day;
                day = turnDay;
                const visitor = turn.role === 'user';

                return (
                    <React.Fragment key={index}>
                        {separator && <li className={styles.day}><span>{turnDay}</span></li>}
                        <li className={visitor ? styles.visitorTurn : styles.assistantTurn}>
                            <div className={visitor ? styles.visitorBubble : styles.assistantBubble}>
                                {turn.items.map((item, itemIndex) => item.tool
                                    ? <ToolStep key={itemIndex} summary={freshSummary(item.tool)} tool={item.tool} />
                                    : <Markdown key={itemIndex} text={item.text || ''} />
                                )}
                            </div>
                            <span className={styles.meta}>
                                {translate(visitor ? 'odiseo_site_assistant.visitor' : 'odiseo_site_assistant.assistant')}
                                {' · '}
                                {formatTime(turn.createdAt)}
                            </span>
                        </li>
                    </React.Fragment>
                );
            })}
        </ol>
    );
}

function ToolStep({summary, tool}: {summary: ?string, tool: Tool}) {
    if (tool.name === 'request_handoff') {
        return (
            <div className={styles.handoff}>
                <div className={styles.step}>
                    <ToolChip name={tool.name} />
                    <span>{label('handoff_topic', tool.topic)}</span>
                    {tool.path && <span className={styles.detail}>· {label('handoff_path', tool.path)}</span>}
                </div>
                {summary && <p className={styles.summary}>{summary}</p>}
            </div>
        );
    }

    const detail = tool.query ? `“${tool.query}”` : tool.title;
    const single = tool.name === 'get_content' && tool.pages.length === 1 ? tool.pages[0] : null;

    return (
        <div className={styles.toolStep}>
            <div className={styles.step}>
                <ToolChip name={tool.name} />
                {single
                    ? <PageLink page={single} />
                    : detail && <span className={styles.detail}>{detail}</span>
                }
            </div>
            {!single && tool.pages.length > 0 &&
                <ul className={styles.pages}>
                    {tool.pages.map((page) => (
                        <li className={styles.page} key={page.content_id}>
                            {page.type && <span className={styles.pageType}>{label('content_type', page.type)}</span>}
                            <PageLink page={page} />
                            {page.note && <span className={styles.pageNote}>{page.note}</span>}
                        </li>
                    ))}
                </ul>
            }
        </div>
    );
}

function ToolChip({name}: {name: string}) {
    return (
        <span className={styles.chip}>
            <Icon className={styles.chipIcon} name={TOOL_ICONS[name] || 'su-more-circle'} />
            {label('tool', name)}
        </span>
    );
}

function PageLink({page}: {page: Page}) {
    if (!page.title) {
        return <span className={styles.gone}>{translate('odiseo_site_assistant.page_gone')}</span>;
    }
    if (!page.url) {
        return <span className={styles.pageTitle}>{page.title}</span>;
    }

    return (
        <a className={styles.pageTitle} href={page.url} rel="noopener noreferrer" target="_blank">
            {page.title}
        </a>
    );
}
