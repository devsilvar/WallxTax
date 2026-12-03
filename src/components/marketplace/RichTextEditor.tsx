import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  CheckCircle2,
  Code,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pencil,
  Quote,
  Underline as UnderlineIcon,
  Unlink,
} from 'lucide-react';
import { renderDescriptionToSafeHtml, stripHtmlToText } from '@/lib/description.ts';

const DEFAULT_MIN_QUALITY_LENGTH = 120;
const DEFAULT_MAX_PLAIN_LENGTH = 4000;
const PLAIN_WARNING_THRESHOLD = 3600;
const DEFAULT_MAX_HTML_LENGTH = 16000;
const HTML_WARNING_THRESHOLD = 14000;

export type RichTextEditorProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minLength?: number;
  maxPlainLength?: number;
  maxLength?: number;
  rows?: number;
  id?: string;
  disabled?: boolean;
};

type ToolbarActionKey =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'h2'
  | 'h3'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'code'
  | 'link';

type ActiveFlags = Record<ToolbarActionKey, boolean> & {
  plainLength: number;
};

type ToolbarButtonItem = {
  key: ToolbarActionKey;
  label: string;
  icon: typeof Bold;
  run: (editor: Editor) => void;
};

const FORMATTING_ITEMS: readonly ToolbarButtonItem[] = [
  {
    key: 'bold',
    label: 'Bold',
    icon: Bold,
    run: (editor) => editor.chain().focus().toggleBold().run(),
  },
  {
    key: 'italic',
    label: 'Italic',
    icon: Italic,
    run: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    key: 'underline',
    label: 'Underline',
    icon: UnderlineIcon,
    run: (editor) => editor.chain().focus().toggleUnderline().run(),
  },
  {
    key: 'h2',
    label: 'Heading 2',
    icon: Heading2,
    run: (editor) => editor.chain().focus().toggleHeading({ level: 2 }).run(),
  },
  {
    key: 'h3',
    label: 'Heading 3',
    icon: Heading3,
    run: (editor) => editor.chain().focus().toggleHeading({ level: 3 }).run(),
  },
  {
    key: 'bulletList',
    label: 'Bullet list',
    icon: List,
    run: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    key: 'orderedList',
    label: 'Numbered list',
    icon: ListOrdered,
    run: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
  {
    key: 'blockquote',
    label: 'Quote',
    icon: Quote,
    run: (editor) => editor.chain().focus().toggleBlockquote().run(),
  },
  {
    key: 'code',
    label: 'Inline code',
    icon: Code,
    run: (editor) => editor.chain().focus().toggleCode().run(),
  },
];

const EXPLICIT_SCHEME_PATTERN = /^[a-z][a-z0-9+.-]*:/i;

function validateLinkUrl(rawUrl: string): { valid: true; normalized: string } | { valid: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Enter a link URL or click Cancel.' };
  }
  const withScheme = EXPLICIT_SCHEME_PATTERN.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Only http:// and https:// URLs are allowed.' };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, error: 'Please enter a valid web address (e.g. https://example.com).' };
  }
}

function getHeightClass(rows: number): string {
  if (rows >= 8) {
    return 'min-h-[13rem]';
  }
  if (rows >= 6) {
    return 'min-h-[10rem]';
  }
  return 'min-h-[7rem]';
}

/**
 * TipTap WYSIWYG rich-text editor with formatting toolbar, safe link popover,
 * DOMPurify-sanitized preview mode, and plain-text quality character counter.
 */
export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write a clear product description...',
  minLength = DEFAULT_MIN_QUALITY_LENGTH,
  maxPlainLength = DEFAULT_MAX_PLAIN_LENGTH,
  maxLength = DEFAULT_MAX_HTML_LENGTH,
  rows = 6,
  id,
  disabled = false,
}: RichTextEditorProps) {
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [isLinkPopoverOpen, setIsLinkPopoverOpen] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const lastEmittedRef = useRef<string | null>(null);

  const initialHtml = useMemo(() => {
    return value ? renderDescriptionToSafeHtml(value) : '';
  }, []);

  const editor = useEditor({
    immediatelyRender: true,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          HTMLAttributes: {
            target: '_blank',
            rel: 'noopener noreferrer nofollow',
          },
        },
        underline: {},
      }),
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        'aria-label': 'Product description',
        class: `rich-description px-3 py-2.5 outline-none ${getHeightClass(rows)}`,
      },
    },
    onUpdate: ({ editor: nextEditor }) => {
      const hasVisibleText = nextEditor.getText().trim().length > 0;
      const nextHtml = hasVisibleText ? nextEditor.getHTML() : '';
      lastEmittedRef.current = nextHtml;
      onChangeRef.current(nextHtml);
    },
  });

  // TipTap v3 publishes an instance for a moment after destroying it:
  // `destroy()` nulls `schema` and `commandManager` while `state` still returns
  // the last document, so any read (`getText`, `getHTML`, `isActive`, `chain`)
  // throws "Cannot read properties of null (reading 'nodes')". That window opens
  // during the React.lazy/Suspense mount of this component, and the instance can
  // die *between* a render and the effects that render scheduled — so checking
  // only at render time is not enough. Every read re-checks `isDestroyed` at the
  // moment it touches the editor; `liveEditor` is only for render-time UI.
  const liveEditor = editor && !editor.isDestroyed ? editor : null;

  useEffect(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }
    editor.setEditable(!disabled);
  }, [disabled, editor]);

  // Synchronize external value updates (e.g., edit modal switches item or restores/discards draft)
  useEffect(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }
    if (value === lastEmittedRef.current) {
      return;
    }

    lastEmittedRef.current = value;
    const nextHtml = value ? renderDescriptionToSafeHtml(value) : '';
    const currentHtml = editor.getText().trim().length > 0 ? editor.getHTML() : '';

    if (currentHtml !== nextHtml) {
      editor.commands.setContent(nextHtml, { emitUpdate: false });
    }
  }, [editor, value]);

  const activeFlags = useEditorState({
    editor: liveEditor,
    selector: ({ editor: snap }): ActiveFlags => {
      if (!snap || snap.isDestroyed) {
        return {
          bold: false,
          italic: false,
          underline: false,
          h2: false,
          h3: false,
          bulletList: false,
          orderedList: false,
          blockquote: false,
          code: false,
          link: false,
          plainLength: stripHtmlToText(value).length,
        };
      }
      return {
        bold: snap.isActive('bold'),
        italic: snap.isActive('italic'),
        underline: snap.isActive('underline'),
        h2: snap.isActive('heading', { level: 2 }),
        h3: snap.isActive('heading', { level: 3 }),
        bulletList: snap.isActive('bulletList'),
        orderedList: snap.isActive('orderedList'),
        blockquote: snap.isActive('blockquote'),
        code: snap.isActive('code'),
        link: snap.isActive('link'),
        plainLength: snap.getText().trim().length,
      };
    },
  });

  const handleOpenLinkPopover = useCallback(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }
    const existingHref = editor.getAttributes('link').href;
    setLinkInput(typeof existingHref === 'string' ? existingHref : '');
    setLinkError(null);
    setIsLinkPopoverOpen((open) => !open);
  }, [editor]);

  const handleApplyLink = useCallback(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }
    const result = validateLinkUrl(linkInput);
    if (!result.valid) {
      setLinkError(result.error);
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: result.normalized }).run();
    setLinkError(null);
    setIsLinkPopoverOpen(false);
  }, [editor, linkInput]);

  const handleRemoveLink = useCallback(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    setLinkInput('');
    setLinkError(null);
    setIsLinkPopoverOpen(false);
  }, [editor]);

  const plainCount = activeFlags?.plainLength ?? stripHtmlToText(value).length;
  const htmlCount = value.length;
  const isOverPlainLimit = plainCount > maxPlainLength;
  const isOverHtmlLimit = htmlCount > maxLength;
  const meetsQualityGoal = plainCount >= minLength;
  const previewHtml = useMemo(() => {
    return mode === 'preview' && value.trim() ? renderDescriptionToSafeHtml(value) : '';
  }, [mode, value]);

  return (
    <div className='rounded-lg border border-gray-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500'>
      {/* Toolbar & Write/Preview Switcher */}
      <div className='flex flex-wrap items-center justify-between gap-2 px-2.5 py-2 bg-gray-50 border-b border-gray-200'>
        <div className='flex flex-wrap items-center gap-0.5' role='toolbar' aria-label='Formatting options'>
          {FORMATTING_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = Boolean(activeFlags?.[item.key]);
            return (
              <button
                key={item.key}
                type='button'
                disabled={disabled || mode === 'preview' || !liveEditor}
                onClick={() => editor && !editor.isDestroyed && item.run(editor)}
                aria-label={item.label}
                aria-pressed={isActive}
                title={item.label}
                className={`p-1.5 rounded text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  isActive
                    ? 'bg-blue-100 text-blue-700 font-semibold'
                    : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'
                }`}
              >
                <Icon className='w-3.5 h-3.5' />
              </button>
            );
          })}

          <button
            type='button'
            disabled={disabled || mode === 'preview' || !liveEditor}
            onClick={handleOpenLinkPopover}
            aria-label='Insert or edit link'
            aria-pressed={Boolean(activeFlags?.link) || isLinkPopoverOpen}
            title='Insert or edit link'
            className={`p-1.5 rounded text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              activeFlags?.link || isLinkPopoverOpen
                ? 'bg-blue-100 text-blue-700 font-semibold'
                : 'text-gray-600 hover:bg-gray-200 hover:text-gray-900'
            }`}
          >
            <Link2 className='w-3.5 h-3.5' />
          </button>

          {activeFlags?.link && mode === 'write' && (
            <button
              type='button'
              disabled={disabled || !liveEditor}
              onClick={handleRemoveLink}
              aria-label='Remove link'
              title='Remove link'
              className='p-1.5 rounded text-xs text-red-600 hover:bg-red-50 transition-colors'
            >
              <Unlink className='w-3.5 h-3.5' />
            </button>
          )}
        </div>

        <div className='inline-flex rounded-md border border-gray-200 bg-white p-0.5' role='tablist' aria-label='Editor view'>
          <button
            type='button'
            role='tab'
            aria-selected={mode === 'write'}
            onClick={() => setMode('write')}
            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${
              mode === 'write' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Pencil className='w-3 h-3' />
            Write
          </button>
          <button
            type='button'
            role='tab'
            aria-selected={mode === 'preview'}
            onClick={() => {
              setIsLinkPopoverOpen(false);
              setMode('preview');
            }}
            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded transition-colors ${
              mode === 'preview' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Eye className='w-3 h-3' />
            Preview
          </button>
        </div>
      </div>

      {/* Inline Link Input Popover */}
      {isLinkPopoverOpen && mode === 'write' && (
        <div className='px-3 py-2 bg-blue-50/60 border-b border-blue-100 space-y-1.5'>
          <div className='flex flex-wrap items-center gap-2'>
            <label htmlFor='richtext-link-input' className='text-xs font-medium text-gray-700'>
              Link URL
            </label>
            <input
              id='richtext-link-input'
              type='url'
              value={linkInput}
              onChange={(event) => {
                setLinkInput(event.target.value);
                if (linkError) {
                  setLinkError(null);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleApplyLink();
                } else if (event.key === 'Escape') {
                  setIsLinkPopoverOpen(false);
                }
              }}
              placeholder='https://example.com'
              className='flex-1 min-w-[12rem] rounded border border-gray-300 bg-white px-2.5 py-1 text-xs text-gray-900 focus:border-blue-500 focus:outline-none'
            />
            <button
              type='button'
              onClick={handleApplyLink}
              className='px-2.5 py-1 rounded bg-blue-600 text-white text-xs font-medium hover:bg-blue-700'
            >
              Apply
            </button>
            <button
              type='button'
              onClick={() => setIsLinkPopoverOpen(false)}
              className='px-2 py-1 rounded border border-gray-300 bg-white text-gray-700 text-xs hover:bg-gray-50'
            >
              Cancel
            </button>
          </div>
          {linkError && <p className='text-xs text-red-600'>{linkError}</p>}
        </div>
      )}

      {/* Editor Surface or Sanitized Preview */}
      {mode === 'write' ? (
        <div className='relative bg-white'>
          {plainCount === 0 && (
            <span
              aria-hidden='true'
              className='pointer-events-none absolute top-2.5 left-3 right-3 text-sm text-gray-400 select-none line-clamp-2'
            >
              {placeholder}
            </span>
          )}
          <EditorContent editor={liveEditor} />
        </div>
      ) : (
        <div className={`px-3 py-2.5 bg-white ${getHeightClass(rows)} overflow-y-auto`}>
          {previewHtml ? (
            <div
              className='rich-description'
              // Preview output is explicitly sanitized via DOMPurify in sanitizeRichHtml
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          ) : (
            <p className='text-sm text-gray-400 italic'>
              Nothing to preview yet. Switch back to Write to describe your listing.
            </p>
          )}
        </div>
      )}

      {/* Footer Character & Quality Counter */}
      <div className='flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-gray-50 border-t border-gray-200 text-xs'>
        <span
          className={
            isOverPlainLimit
              ? 'text-red-600 font-medium'
              : plainCount >= PLAIN_WARNING_THRESHOLD
                ? 'text-amber-700 font-medium'
                : meetsQualityGoal
                  ? 'inline-flex items-center gap-1 text-emerald-700 font-medium'
                  : 'text-gray-600'
          }
        >
          {!isOverPlainLimit && meetsQualityGoal && <CheckCircle2 className='w-3.5 h-3.5' />}
          {plainCount >= PLAIN_WARNING_THRESHOLD
            ? `${plainCount} / ${maxPlainLength} chars (${isOverPlainLimit ? 'limit exceeded' : 'max readable'})`
            : `${plainCount} / ${minLength} chars ${
                meetsQualityGoal
                  ? '(quality target met)'
                  : plainCount < 10
                    ? '(10+ required; 120+ recommended)'
                    : '(recommended for quality target)'
              }`}
        </span>

        {htmlCount >= HTML_WARNING_THRESHOLD && (
          <span className={isOverHtmlLimit ? 'text-red-600 font-medium' : 'text-amber-700'}>
            {htmlCount} / {maxLength} formatted chars
          </span>
        )}
      </div>
    </div>
  );
}
