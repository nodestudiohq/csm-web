'use client';

import { useState } from 'react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';
import {
    Bold,
    Heading2,
    Heading3,
    ImagePlus,
    Italic,
    Link as LinkIcon,
    List,
    ListOrdered,
    Quote,
    Redo2,
    SquareCode,
    Strikethrough,
    Subscript as SubscriptIcon,
    Superscript as SuperscriptIcon,
    Table2,
    Trash2,
    Underline as UnderlineIcon,
    Undo2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Media, MediaPickerDialog } from '@/components/media/media-picker-dialog';
import { cn } from '@/lib/utils';

const EDITOR_CLASS = [
    'min-h-96 px-3 py-2 text-sm focus:outline-none',
    '[&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold',
    '[&_h3]:mt-3 [&_h3]:text-lg [&_h3]:font-semibold',
    '[&_h4]:mt-3 [&_h4]:font-semibold',
    '[&_p]:my-2',
    '[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6',
    '[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6',
    '[&_blockquote]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_blockquote]:italic',
    '[&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:font-mono',
    '[&_a]:text-primary [&_a]:underline',
    '[&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-md',
    '[&_img.ProseMirror-selectednode]:ring-2 [&_img.ProseMirror-selectednode]:ring-primary',
    '[&_table]:my-3 [&_table]:w-full [&_table]:table-fixed [&_table]:border-collapse',
    '[&_th]:border [&_th]:bg-muted [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:align-top [&_th]:font-semibold',
    '[&_td]:border [&_td]:px-2 [&_td]:py-1.5 [&_td]:align-top',
    '[&_th_p]:my-0 [&_td_p]:my-0',
    '[&_.selectedCell]:bg-primary/15',
].join(' ');

// Defined once at module level so the extension is not recreated on every render.
// Centers the image with an inline style (saved into the HTML, so it works on the public site too).
const CenteredImage = Image.configure({
    HTMLAttributes: {
        style: 'display:block;margin-left:auto;margin-right:auto;height:auto;max-width:100%;',
    },
});

// Display width cap so images don't look too large (never upscaled beyond the original)
const IMAGE_MAX_WIDTH = 360;

type Mode = 'visual' | 'code';

// Tiptap serialises to one long line; add line breaks between blocks so the code view is editable
const formatHtml = (html: string) =>
    html.replace(/<\/(p|h[2-4]|blockquote|pre|ul|ol|li|table|thead|tbody|tr|th|td)>(?!\n)/g, '</$1>\n').trim();

function ModeButton({
    active,
    onClick,
    children,
}: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <Button
            type="button"
            variant={active ? 'secondary' : 'ghost'}
            size="sm"
            className="h-8"
            aria-pressed={active}
            onClick={onClick}
        >
            {children}
        </Button>
    );
}

function ToolbarButton({
    label,
    active,
    disabled,
    onClick,
    children,
}: {
    label: string;
    active?: boolean;
    disabled?: boolean;
    onClick: () => void;
    children: React.ReactNode;
}) {
    return (
        <Button
            type="button"
            variant={active ? 'secondary' : 'ghost'}
            size="icon"
            className="size-8"
            aria-label={label}
            aria-pressed={active}
            title={label}
            disabled={disabled}
            onClick={onClick}
        >
            {children}
        </Button>
    );
}

function TableAction({ label, disabled, onClick }: { label: string; disabled?: boolean; onClick: () => void }) {
    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            disabled={disabled}
            onClick={onClick}
        >
            {label}
        </Button>
    );
}

function setLink(editor: Editor) {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL', previous ?? 'https://');
    if (url === null) return;

    const chain = editor.chain().focus().extendMarkRange('link');
    if (url.trim() === '') chain.unsetLink().run();
    else chain.setLink({ href: url.trim() }).run();
}

export function HtmlEditor({
    value,
    onChange,
    invalid,
    stickyTop = 'top-0',
}: {
    value: string;
    onChange: (html: string) => void;
    invalid?: boolean;
    /** Tailwind top-* class for the sticky toolbar; use e.g. 'top-14' if the admin has a sticky header */
    stickyTop?: string;
}) {
    const [mode, setMode] = useState<Mode>('visual');
    const [code, setCode] = useState('');
    const [pickerOpen, setPickerOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const editor = useEditor({
        immediatelyRender: false,
        shouldRerenderOnTransaction: true, // keeps active toolbar states in sync
        extensions: [
            StarterKit.configure({
                heading: { levels: [2, 3, 4] },
                link: { openOnClick: false, autolink: true, defaultProtocol: 'https' },
            }),
            CenteredImage,
            Subscript,
            Superscript,
            // resizable off: saved HTML has no <colgroup> or inline widths
            Table.configure({ resizable: false }),
            TableRow,
            TableHeader,
            TableCell,
        ],
        content: value,
        editorProps: { attributes: { class: EDITOR_CLASS } },
        // An empty document serialises to '' instead of '<p></p>'
        onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
    });

    function switchMode(next: Mode) {
        if (!editor || next === mode) return;

        if (next === 'code') {
            setCode(editor.isEmpty ? '' : formatHtml(editor.getHTML()));
        } else {
            // Round-trip through the editor so the saved value matches what Visual shows
            editor.commands.setContent(code, { emitUpdate: false });
            onChange(editor.isEmpty ? '' : editor.getHTML());
        }
        setError(null);
        setMode(next);
    }

    function handleSelect(selection: Media | Media[]) {
        const picked = Array.isArray(selection) ? selection[0] : selection;

        if (!picked) return;

        if (!picked.mimeType.startsWith('image/')) {
            setError('Please choose an image, not a PDF.');
            return;
        }

        setError(null);

        // Never upscale: cap the display width, or use the original width if it's smaller.
        const width = picked.width ? Math.min(picked.width, IMAGE_MAX_WIDTH) : IMAGE_MAX_WIDTH;
        const height = picked.width && picked.height ? Math.round((picked.height / picked.width) * width) : null;

        editor
            ?.chain()
            .focus()
            .insertContent({
                type: 'image',
                attrs: {
                    src: picked.url,
                    alt: picked.alt ?? picked.fileName,
                    width,
                    height,
                },
            })
            .run();
        setPickerOpen(false);
    }

    if (!editor) {
        return <div className="min-h-96 animate-pulse rounded-md border bg-muted/40" aria-busy="true" />;
    }

    return (
        <div
            className={cn(
                'rounded-md border focus-within:ring-2 focus-within:ring-ring/50',
                invalid && 'border-destructive'
            )}
        >
            <div className={cn('sticky z-10 rounded-t-md border-b bg-background', stickyTop)}>
                <div className="flex flex-wrap items-center gap-0.5 p-1">
                    {mode === 'visual' ? (
                        <>
                            <ToolbarButton
                                label="Bold"
                                active={editor.isActive('bold')}
                                onClick={() => editor.chain().focus().toggleBold().run()}
                            >
                                <Bold className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Italic"
                                active={editor.isActive('italic')}
                                onClick={() => editor.chain().focus().toggleItalic().run()}
                            >
                                <Italic className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Underline"
                                active={editor.isActive('underline')}
                                onClick={() => editor.chain().focus().toggleUnderline().run()}
                            >
                                <UnderlineIcon className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Strikethrough"
                                active={editor.isActive('strike')}
                                onClick={() => editor.chain().focus().toggleStrike().run()}
                            >
                                <Strikethrough className="size-4" />
                            </ToolbarButton>

                            <span className="mx-1 h-5 w-px bg-border" />

                            <ToolbarButton
                                label="Heading 2"
                                active={editor.isActive('heading', { level: 2 })}
                                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                            >
                                <Heading2 className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Heading 3"
                                active={editor.isActive('heading', { level: 3 })}
                                onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                            >
                                <Heading3 className="size-4" />
                            </ToolbarButton>

                            <span className="mx-1 h-5 w-px bg-border" />

                            <ToolbarButton
                                label="Subscript"
                                active={editor.isActive('subscript')}
                                onClick={() => editor.chain().focus().toggleSubscript().run()}
                            >
                                <SubscriptIcon className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Superscript"
                                active={editor.isActive('superscript')}
                                onClick={() => editor.chain().focus().toggleSuperscript().run()}
                            >
                                <SuperscriptIcon className="size-4" />
                            </ToolbarButton>

                            <span className="mx-1 h-5 w-px bg-border" />

                            <ToolbarButton
                                label="Bullet list"
                                active={editor.isActive('bulletList')}
                                onClick={() => editor.chain().focus().toggleBulletList().run()}
                            >
                                <List className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Numbered list"
                                active={editor.isActive('orderedList')}
                                onClick={() => editor.chain().focus().toggleOrderedList().run()}
                            >
                                <ListOrdered className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Quote"
                                active={editor.isActive('blockquote')}
                                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                            >
                                <Quote className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Code block"
                                active={editor.isActive('codeBlock')}
                                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                            >
                                <SquareCode className="size-4" />
                            </ToolbarButton>

                            <span className="mx-1 h-5 w-px bg-border" />

                            <ToolbarButton
                                label="Link"
                                active={editor.isActive('link')}
                                onClick={() => setLink(editor)}
                            >
                                <LinkIcon className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton label="Insert image" onClick={() => setPickerOpen(true)}>
                                <ImagePlus className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Insert table"
                                active={editor.isActive('table')}
                                disabled={editor.isActive('table')}
                                onClick={() =>
                                    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
                                }
                            >
                                <Table2 className="size-4" />
                            </ToolbarButton>

                            <span className="mx-1 h-5 w-px bg-border" />

                            <ToolbarButton
                                label="Undo"
                                disabled={!editor.can().undo()}
                                onClick={() => editor.chain().focus().undo().run()}
                            >
                                <Undo2 className="size-4" />
                            </ToolbarButton>
                            <ToolbarButton
                                label="Redo"
                                disabled={!editor.can().redo()}
                                onClick={() => editor.chain().focus().redo().run()}
                            >
                                <Redo2 className="size-4" />
                            </ToolbarButton>
                        </>
                    ) : (
                        <span className="px-2 text-xs text-muted-foreground">
                            Editing raw HTML. Tags the editor doesn&apos;t support are removed when you switch back to
                            Visual.
                        </span>
                    )}

                    <div className="ml-auto flex gap-0.5">
                        <ModeButton active={mode === 'visual'} onClick={() => switchMode('visual')}>
                            Visual
                        </ModeButton>
                        <ModeButton active={mode === 'code'} onClick={() => switchMode('code')}>
                            HTML
                        </ModeButton>
                    </div>
                </div>

                {/* Table controls: only while the cursor is inside a table */}
                {mode === 'visual' && editor.isActive('table') && (
                    <div className="flex flex-wrap items-center gap-1 border-t bg-muted/40 px-2 py-1">
                        <span className="mr-1 text-xs font-medium text-muted-foreground">Table</span>
                        <TableAction label="Row above" onClick={() => editor.chain().focus().addRowBefore().run()} />
                        <TableAction label="Row below" onClick={() => editor.chain().focus().addRowAfter().run()} />
                        <TableAction label="Col left" onClick={() => editor.chain().focus().addColumnBefore().run()} />
                        <TableAction label="Col right" onClick={() => editor.chain().focus().addColumnAfter().run()} />

                        <span className="mx-1 h-5 w-px bg-border" />

                        <TableAction
                            label="Delete row"
                            disabled={!editor.can().deleteRow()}
                            onClick={() => editor.chain().focus().deleteRow().run()}
                        />
                        <TableAction
                            label="Delete col"
                            disabled={!editor.can().deleteColumn()}
                            onClick={() => editor.chain().focus().deleteColumn().run()}
                        />

                        <span className="mx-1 h-5 w-px bg-border" />

                        <TableAction
                            label="Header row"
                            onClick={() => editor.chain().focus().toggleHeaderRow().run()}
                        />
                        <TableAction
                            label="Merge / split"
                            disabled={!editor.can().mergeOrSplit()}
                            onClick={() => editor.chain().focus().mergeOrSplit().run()}
                        />

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="ml-auto h-7 text-destructive hover:text-destructive"
                            onClick={() => editor.chain().focus().deleteTable().run()}
                        >
                            <Trash2 className="size-3.5" />
                            Delete table
                        </Button>
                    </div>
                )}
            </div>

            {/* Kept mounted (just hidden) so undo history and the editor instance survive mode switches */}
            <div hidden={mode === 'code'}>
                <EditorContent editor={editor} />
            </div>

            {mode === 'code' && (
                <textarea
                    value={code}
                    spellCheck={false}
                    aria-label="HTML source"
                    onChange={(e) => {
                        setCode(e.target.value);
                        onChange(e.target.value.trim() ? e.target.value : '');
                    }}
                    className="block min-h-96 w-full resize-y bg-transparent px-3 py-2 font-mono text-sm focus:outline-none"
                />
            )}

            {error && <p className="border-t px-3 py-2 text-xs text-destructive">{error}</p>}

            <MediaPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onSelect={handleSelect} />
        </div>
    );
}
