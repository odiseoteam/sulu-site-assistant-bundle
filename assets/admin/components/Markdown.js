// @flow
import React from 'react';
import type {Node} from 'react';
import styles from './markdown.scss';

// The assistant's Markdown as React elements, never raw HTML: paragraphs, lists, headings, quotes,
// bold, italics, code and links to http(s), mailto:, tel: or a path of the site.
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<>()]+|\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;
const URL_TRAIL = /[.,;:!?]+$/;
const BULLET = /^\s*[-*•]\s+/;
const ORDERED = /^\s*\d+[.)]\s+/;
const HEADING = /^\s*#{1,4}\s+(.*)$/;
const QUOTE = /^\s*>\s?/;

function safeUrl(url: string): ?string {
    if (url.startsWith('/') && !url.startsWith('//')) {
        return url;
    }

    return /^(https?:|mailto:|tel:)/i.test(url) ? url : null;
}

function link(label: string, url: string, key: number): Node {
    const href = safeUrl(url);
    if (!href) {
        return label;
    }

    return <a href={href} key={key} rel="noopener noreferrer" target="_blank">{label}</a>;
}

function inline(text: string): Array<Node> {
    const parts = [];
    let last = 0;
    let key = 0;
    for (const match of text.matchAll(INLINE)) {
        const token = match[0];
        const at = match.index || 0;
        if (at > last) {
            parts.push(text.slice(last, at));
        }
        if (token.startsWith('**')) {
            parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>);
        } else if (token.startsWith('`')) {
            parts.push(<code key={key++}>{token.slice(1, -1)}</code>);
        } else if (token.startsWith('[')) {
            const [, label, url] = token.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/) || [];
            parts.push(link(label, url, key++));
        } else if (token.startsWith('http')) {
            const trail = (token.match(URL_TRAIL) || [''])[0];
            const url = trail ? token.slice(0, -trail.length) : token;
            parts.push(link(url, url, key++));
            if (trail) {
                parts.push(trail);
            }
        } else {
            parts.push(<em key={key++}>{token.slice(1, -1)}</em>);
        }
        last = at + token.length;
    }
    if (last < text.length) {
        parts.push(text.slice(last));
    }

    return parts;
}

export default function Markdown({text}: {text: string}) {
    const blocks = [];
    let list = null;
    let paragraph = [];

    const flushParagraph = () => {
        if (paragraph.length > 0) {
            const lines = paragraph;
            blocks.push(
                <p key={blocks.length}>
                    {lines.map((line, index) => (
                        <React.Fragment key={index}>{index > 0 && <br />}{inline(line)}</React.Fragment>
                    ))}
                </p>
            );
            paragraph = [];
        }
    };
    const flushList = () => {
        if (list) {
            const {ordered, items} = list;
            const Tag = ordered ? 'ol' : 'ul';
            blocks.push(<Tag key={blocks.length}>{items.map((item, index) => <li key={index}>{inline(item)}</li>)}</Tag>);
            list = null;
        }
    };

    for (const line of text.split('\n')) {
        const ordered = ORDERED.test(line);
        if (ordered || BULLET.test(line)) {
            flushParagraph();
            if (!list || list.ordered !== ordered) {
                flushList();
                list = {items: [], ordered};
            }
            list.items.push(line.replace(ordered ? ORDERED : BULLET, ''));
            continue;
        }
        flushList();
        if (line.trim() === '') {
            flushParagraph();
            continue;
        }
        const heading = line.match(HEADING);
        if (heading) {
            flushParagraph();
            blocks.push(<p className={styles.heading} key={blocks.length}>{inline(heading[1])}</p>);
            continue;
        }
        if (QUOTE.test(line)) {
            flushParagraph();
            blocks.push(<blockquote key={blocks.length}>{inline(line.replace(QUOTE, ''))}</blockquote>);
            continue;
        }
        paragraph.push(line);
    }
    flushParagraph();
    flushList();

    return <div className={styles.markdown}>{blocks}</div>;
}
