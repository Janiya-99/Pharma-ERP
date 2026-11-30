import React, { useEffect, useRef } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  Strikethrough,
  Underline,
  Variable,
} from "lucide-react";
import { MERGE_VARIABLE_GROUPS } from "./PrintCanvasTypes";

interface WordToolbarProps {
  fontFamily: string;
  fontSizePt: number;
  textColor: string;
  onFontFamilyChange: (font: string) => void;
  onFontSizeChange: (sizePt: number) => void;
  onExecCommand: (command: string, value?: string) => void;
  onInsertToken: (token: string) => void;
}

const FONT_FAMILIES = [
  "Inter",
  "Georgia",
  "Times New Roman",
  "Arial",
  "Trebuchet MS",
  "Courier New",
];

const FONT_SIZES = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32];

export const WordFormattingRibbon: React.FC<WordToolbarProps> = ({
  fontFamily,
  fontSizePt,
  textColor,
  onFontFamilyChange,
  onFontSizeChange,
  onExecCommand,
  onInsertToken,
}) => {
  return (
    <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-white border-b border-slate-200 shadow-2xs text-slate-700">
      {/* Font Family */}
      <select
        value={fontFamily}
        onChange={(e) => {
          onFontFamilyChange(e.target.value);
          onExecCommand("fontName", e.target.value);
        }}
        className="h-8 px-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-500"
        title="Font Family"
      >
        {FONT_FAMILIES.map((f) => (
          <option key={f} value={f}>
            {f}
          </option>
        ))}
      </select>

      {/* Font Size */}
      <select
        value={fontSizePt}
        onChange={(e) => onFontSizeChange(Number(e.target.value))}
        className="h-8 px-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-500"
        title="Font Size (pt)"
      >
        {FONT_SIZES.map((s) => (
          <option key={s} value={s}>
            {s} pt
          </option>
        ))}
      </select>

      <div className="h-5 w-px bg-slate-200 mx-0.5" />

      {/* Style Buttons */}
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("bold");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-700"
        title="Bold"
      >
        <Bold className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("italic");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-700"
        title="Italic"
      >
        <Italic className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("underline");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-700"
        title="Underline"
      >
        <Underline className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("strikeThrough");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100 text-slate-700"
        title="Strikethrough"
      >
        <Strikethrough className="h-3.5 w-3.5" />
      </button>

      {/* Text Color */}
      <label
        className="h-8 px-2 flex items-center gap-1 rounded-md hover:bg-slate-100 cursor-pointer text-xs font-semibold"
        title="Text Color"
      >
        <span>A</span>
        <input
          type="color"
          value={textColor.startsWith("#") ? textColor : "#0f172a"}
          onChange={(e) => onExecCommand("foreColor", e.target.value)}
          className="h-4 w-4 border-0 p-0 bg-transparent cursor-pointer"
        />
      </label>

      <div className="h-5 w-px bg-slate-200 mx-0.5" />

      {/* Alignment */}
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("justifyLeft");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100"
        title="Align Left"
      >
        <AlignLeft className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("justifyCenter");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100"
        title="Align Center"
      >
        <AlignCenter className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("justifyRight");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100"
        title="Align Right"
      >
        <AlignRight className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("justifyFull");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100"
        title="Justify"
      >
        <AlignJustify className="h-3.5 w-3.5" />
      </button>

      <div className="h-5 w-px bg-slate-200 mx-0.5" />

      {/* Lists */}
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("insertUnorderedList");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100"
        title="Bullet List"
      >
        <List className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          onExecCommand("insertOrderedList");
        }}
        className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-slate-100"
        title="Numbered List"
      >
        <ListOrdered className="h-3.5 w-3.5" />
      </button>

      <div className="h-5 w-px bg-slate-200 mx-0.5" />

      {/* Insert Merge Variable */}
      <div className="flex items-center gap-1">
        <Variable className="h-3.5 w-3.5 text-indigo-600" />
        <select
          value=""
          onChange={(e) => {
            if (e.target.value) {
              onInsertToken(e.target.value);
            }
          }}
          className="h-8 px-2 text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-md focus:outline-none"
          title="Insert Dynamic Variable"
        >
          <option value="">+ Insert Field</option>
          {MERGE_VARIABLE_GROUPS.map((g) => (
            <optgroup key={g.group} label={g.group}>
              {g.items.map((item) => (
                <option key={item.token} value={item.token}>
                  {item.label} ({item.token})
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
    </div>
  );
};

interface InlineRichTextProps {
  html: string;
  isEditing: boolean;
  style: React.CSSProperties;
  onChange: (nextHtml: string) => void;
  onBlur: () => void;
}

export const InlineWordTextBlock: React.FC<InlineRichTextProps> = ({
  html,
  isEditing,
  style,
  onChange,
  onBlur,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing && editorRef.current) {
      editorRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    if (editorRef.current && !isEditing && editorRef.current.innerHTML !== html) {
      editorRef.current.innerHTML = html;
    }
  }, [html, isEditing]);

  return (
    <div
      ref={editorRef}
      contentEditable={isEditing}
      suppressContentEditableWarning
      onInput={(e) => onChange((e.currentTarget as HTMLDivElement).innerHTML)}
      onBlur={onBlur}
      style={style}
      className={`w-full h-full outline-none overflow-hidden ${
        isEditing ? "cursor-text ring-2 ring-indigo-500/40 rounded-sm bg-white/90" : ""
      }`}
      dangerouslySetInnerHTML={isEditing ? undefined : { __html: html }}
    />
  );
};
