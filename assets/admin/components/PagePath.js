// @flow
import React from 'react';

// A page of the site by its path, opened in a new tab; anything else stays text.
export default function PagePath({path}: {path: string}) {
    if (!path.startsWith('/') || path.startsWith('//')) {
        return <span>{path}</span>;
    }

    return <a href={path} rel="noopener noreferrer" target="_blank">{path}</a>;
}
