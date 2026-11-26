'use client';

import { useCallback, useEffect, useState } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import PlaceholderExtension from '@tiptap/extension-placeholder';

interface TiptapEditorProps {
  content: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  placeholder?: string;
  error?: string;
}

function Toolbar({ editor, disabled }: { editor: Editor; disabled?: boolean }) {
  const [linkUrl, setLinkUrl] = useState('');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [showImageInput, setShowImageInput] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  const addLink = useCallback(() => {
    if (linkUrl) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run();
      setLinkUrl('');
      setShowLinkInput(false);
    }
  }, [editor, linkUrl]);

  const addImage = useCallback(() => {
    if (imageUrl) {
      editor.chain().focus().setImage({ src: imageUrl }).run();
      setImageUrl('');
      setShowImageInput(false);
    }
  }, [editor, imageUrl]);

  const btn = (active: boolean, label: string, onClick: () => void) => (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`min-h-[36px] min-w-[36px] px-2 py-1 rounded text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-40 ${
        active
          ? 'bg-blue-100 text-blue-700'
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-1 px-3 py-2 border-b border-gray-200 bg-gray-50 rounded-t-lg">
      {btn(false, '↩', () => editor.chain().focus().undo().run())}
      {btn(false, '↪', () => editor.chain().focus().redo().run())}
      <span className="w-px h-5 bg-gray-300 mx-1" />
      {btn(editor.isActive('bold'), 'B', () => editor.chain().focus().toggleBold().run())}
      {btn(editor.isActive('italic'), 'I', () => editor.chain().focus().toggleItalic().run())}
      {btn(editor.isActive('strike'), 'S', () => editor.chain().focus().toggleStrike().run())}
      {btn(editor.isActive('code'), '<>', () => editor.chain().focus().toggleCode().run())}
      <span className="w-px h-5 bg-gray-300 mx-1" />
      {btn(editor.isActive('heading', { level: 2 }), 'H2', () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
      {btn(editor.isActive('heading', { level: 3 }), 'H3', () => editor.chain().focus().toggleHeading({ level: 3 }).run())}
      <span className="w-px h-5 bg-gray-300 mx-1" />
      {btn(editor.isActive('bulletList'), '•', () => editor.chain().focus().toggleBulletList().run())}
      {btn(editor.isActive('orderedList'), '1.', () => editor.chain().focus().toggleOrderedList().run())}
      {btn(editor.isActive('blockquote'), '"', () => editor.chain().focus().toggleBlockquote().run())}
      <span className="w-px h-5 bg-gray-300 mx-1" />
      <div className="relative">
        {btn(editor.isActive('link'), '🔗', () => {
          if (editor.isActive('link')) {
            editor.chain().focus().unsetLink().run();
          } else {
            setShowLinkInput(!showLinkInput);
            setShowImageInput(false);
          }
        })}
        {showLinkInput && (
          <div className="absolute top-full left-0 mt-1 z-10 flex gap-1 p-2 bg-white border border-gray-200 rounded-lg shadow-lg">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="w-48 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              onKeyDown={(e) => e.key === 'Enter' && addLink()}
            />
            <button
              type="button"
              onClick={addLink}
              className="px-2 py-1 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              Set
            </button>
          </div>
        )}
      </div>
      <div className="relative">
        {btn(false, '🖼', () => {
          setShowImageInput(!showImageInput);
          setShowLinkInput(false);
        })}
        {showImageInput && (
          <div className="absolute top-full left-0 mt-1 z-10 flex gap-1 p-2 bg-white border border-gray-200 rounded-lg shadow-lg">
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="URL gambar..."
              className="w-48 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              onKeyDown={(e) => e.key === 'Enter' && addImage()}
            />
            <button
              type="button"
              onClick={addImage}
              className="px-2 py-1 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              Tambah
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TiptapEditor({
  content,
  onChange,
  disabled = false,
  placeholder = 'Tulis konten berita di sini...',
  error,
}: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-blue-600 underline hover:text-blue-800' },
      }),
      ImageExtension.configure({
        HTMLAttributes: { class: 'max-w-full h-auto rounded-lg my-4' },
      }),
      PlaceholderExtension.configure({ placeholder }),
    ],
    content,
    editable: !disabled,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [editor, content]);

  useEffect(() => {
    if (editor) {
      editor.setEditable(!disabled);
    }
  }, [editor, disabled]);

  return (
    <div>
      <div className={`rounded-lg border ${error ? 'border-red-400' : 'border-gray-300'} overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500`}>
        {editor && <Toolbar editor={editor} disabled={disabled} />}
        <div className="px-4 py-3 min-h-[320px]">
          <EditorContent editor={editor} />
        </div>
      </div>
      {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
    </div>
  );
}
