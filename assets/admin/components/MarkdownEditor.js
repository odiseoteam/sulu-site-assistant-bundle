// @flow
import React from 'react';
import ReactDOM from 'react-dom';
import EasyMDE from 'easymde';
import {translate} from 'sulu-admin-bundle/utils';
import Markdown from './Markdown';
import 'easymde/dist/easymde.min.css';
import './markdownEditor.css';

type Props = {|
    disabled: boolean,
    onChange: (value: string) => void,
    value: string,
|};

// Tabler icons (MIT), inline: nothing is fetched from elsewhere.
const svg = (paths: string) => '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" '
    + 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon">'
    + paths.split('|').map((d) => `<path d="${d}"/>`).join('') + '</svg>';

const ICONS = {
    bold: svg('M7 5h6a3.5 3.5 0 0 1 0 7h-6z|M13 12h1a3.5 3.5 0 0 1 0 7h-7v-7'),
    heading: svg('M7 12h10|M7 5v14|M17 5v14|M15 19h4|M15 5h4|M5 19h4|M5 5h4'),
    italic: svg('M11 5l6 0|M7 19l6 0|M14 5l-4 14'),
    link: svg('M9 15l6 -6|M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464'
        + '|M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463'),
    list: svg('M9 6l11 0|M9 12l11 0|M9 18l11 0|M5 6l0 .01|M5 12l0 .01|M5 18l0 .01'),
    ordered_list: svg('M11 6h9|M11 12h9|M12 18h8|M4 16a2 2 0 1 1 4 0c0 .591 -.5 1 -1 1.5l-3 2.5h4|M6 10v-6l-2 2'),
    preview: svg('M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0|M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6'),
    side_by_side: svg('M4 4m0 2a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2z|M12 4l0 16'),
};

const button = (name: string, action: Function, extra: Object = {}) => ({
    action,
    className: `odiseo-site-assistant-md-${name}`,
    icon: ICONS[name],
    name,
    title: translate(`odiseo_site_assistant.markdown.${name}`),
    ...extra,
});

// A document's text in EasyMDE: a toolbar for the Markdown the assistant reads, and a preview
// drawn by the same renderer as the transcript, so no raw HTML is ever shown.
export default class MarkdownEditor extends React.Component<Props> {
    textarea: ?HTMLTextAreaElement;
    editor: ?Object;

    componentDidMount() {
        const editor = new EasyMDE({
            autoDownloadFontAwesome: false,
            element: this.textarea,
            initialValue: this.props.value,
            minHeight: '320px',
            nativeSpellcheck: true,
            previewRender: (text, preview) => {
                ReactDOM.render(<Markdown text={text} />, preview);

                return null;
            },
            sideBySideFullscreen: false,
            spellChecker: false,
            status: false,
            toolbar: [
                button('heading', EasyMDE.toggleHeading2),
                button('bold', EasyMDE.toggleBold),
                button('italic', EasyMDE.toggleItalic),
                '|',
                button('list', EasyMDE.toggleUnorderedList),
                button('ordered_list', EasyMDE.toggleOrderedList),
                button('link', EasyMDE.drawLink),
                '|',
                button('preview', EasyMDE.togglePreview, {noDisable: true}),
                button('side_by_side', EasyMDE.toggleSideBySide, {noDisable: true, noMobile: true}),
            ],
        });
        editor.codemirror.on('change', () => {
            const value = editor.value();
            if (value !== this.props.value) {
                this.props.onChange(value);
            }
        });
        editor.codemirror.setOption('readOnly', this.props.disabled ? 'nocursor' : false);
        this.editor = editor;
    }

    componentDidUpdate(previous: Props) {
        const {editor} = this;
        if (!editor) {
            return;
        }
        // A save, a discard or a copied version replaces the text from outside.
        if (this.props.value !== editor.value()) {
            editor.value(this.props.value);
        }
        if (previous.disabled !== this.props.disabled) {
            editor.codemirror.setOption('readOnly', this.props.disabled ? 'nocursor' : false);
        }
    }

    componentWillUnmount() {
        this.editor?.toTextArea();
        this.editor = null;
    }

    setTextarea = (textarea: ?HTMLTextAreaElement) => {
        this.textarea = textarea;
    };

    render() {
        return (
            <div className="odiseo-site-assistant-md">
                <textarea defaultValue={this.props.value} ref={this.setTextarea} />
            </div>
        );
    }
}
