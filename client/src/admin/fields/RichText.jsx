import { useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import { Bold, Italic, Underline, Strikethrough, Heading2, Heading3, List, ListOrdered, Quote, Link as LinkIcon, Unlink, AlignLeft, AlignCenter, AlignRight, Undo2, Redo2, RemoveFormatting, Minus } from 'lucide-react';
import { cx } from '../ui.jsx';

function Tool({ on, active, icon: I, title }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={on}
      className={cx('grid size-7 place-items-center rounded transition', active ? 'bg-zinc-900 text-white' : 'text-zinc-600 hover:bg-zinc-200')}
    >
      <I className="size-3.5" />
    </button>
  );
}

export default function RichText({ value, onChange, dir = 'ltr', placeholder }) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, autolink: true } }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ],
    content: value || '',
    immediatelyRender: false,
    editorProps: { attributes: { class: 'tiptap prose prose-sm max-w-none px-3 py-2.5', dir, 'data-placeholder': placeholder || '' } },
    onUpdate: ({ editor: ed }) => onChange(ed.isEmpty ? '' : ed.getHTML()),
  });

  // Sync when the value is changed from outside (undo, language switch, reorder)
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const current = editor.isEmpty ? '' : editor.getHTML();
    if ((value || '') !== current) editor.commands.setContent(value || '', { emitUpdate: false });
  }, [value, editor]);

  if (!editor) return <div className="h-40 rounded-lg border border-zinc-200 bg-zinc-50" />;
  const c = () => editor.chain().focus();
  const setLink = () => {
    const prev = editor.getAttributes('link').href || '';
    const url = window.prompt('URL', prev);
    if (url === null) return;
    if (!url) c().unsetLink().run();
    else c().extendMarkRange('link').setLink({ href: url }).run();
  };
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white focus-within:border-zinc-400 focus-within:ring-4 focus-within:ring-zinc-100">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-zinc-100 bg-zinc-50 p-1" dir="ltr">
        <Tool icon={Bold} title="Bold" active={editor.isActive('bold')} on={() => c().toggleBold().run()} />
        <Tool icon={Italic} title="Italic" active={editor.isActive('italic')} on={() => c().toggleItalic().run()} />
        <Tool icon={Underline} title="Underline" active={editor.isActive('underline')} on={() => c().toggleUnderline().run()} />
        <Tool icon={Strikethrough} title="Strike" active={editor.isActive('strike')} on={() => c().toggleStrike().run()} />
        <span className="mx-1 h-5 w-px bg-zinc-200" />
        <Tool icon={Heading2} title="H2" active={editor.isActive('heading', { level: 2 })} on={() => c().toggleHeading({ level: 2 }).run()} />
        <Tool icon={Heading3} title="H3" active={editor.isActive('heading', { level: 3 })} on={() => c().toggleHeading({ level: 3 }).run()} />
        <Tool icon={List} title="Bullets" active={editor.isActive('bulletList')} on={() => c().toggleBulletList().run()} />
        <Tool icon={ListOrdered} title="Numbers" active={editor.isActive('orderedList')} on={() => c().toggleOrderedList().run()} />
        <Tool icon={Quote} title="Quote" active={editor.isActive('blockquote')} on={() => c().toggleBlockquote().run()} />
        <Tool icon={Minus} title="Divider" on={() => c().setHorizontalRule().run()} />
        <span className="mx-1 h-5 w-px bg-zinc-200" />
        <Tool icon={AlignLeft} title="Left" active={editor.isActive({ textAlign: 'left' })} on={() => c().setTextAlign('left').run()} />
        <Tool icon={AlignCenter} title="Center" active={editor.isActive({ textAlign: 'center' })} on={() => c().setTextAlign('center').run()} />
        <Tool icon={AlignRight} title="Right" active={editor.isActive({ textAlign: 'right' })} on={() => c().setTextAlign('right').run()} />
        <span className="mx-1 h-5 w-px bg-zinc-200" />
        <Tool icon={LinkIcon} title="Link" active={editor.isActive('link')} on={setLink} />
        <Tool icon={Unlink} title="Remove link" on={() => c().unsetLink().run()} />
        <Tool icon={RemoveFormatting} title="Clear formatting" on={() => c().unsetAllMarks().clearNodes().run()} />
        <span className="flex-1" />
        <Tool icon={Undo2} title="Undo" on={() => c().undo().run()} />
        <Tool icon={Redo2} title="Redo" on={() => c().redo().run()} />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
