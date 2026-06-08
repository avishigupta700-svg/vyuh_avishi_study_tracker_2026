import React, { useState, useRef, useContext } from "react";
import { Search, Image, Download, Trash, Tag, Bold, Italic, List, AlertCircle, FileSpreadsheet, Eye, Edit } from "lucide-react";
import DOMPurify from "dompurify";
import { ThemeContext } from "../App";
import { TopicData } from "../types";

export interface NotesEditorProps {
  chapterId: string;
  chapterName: string;
  initialNote: string;
  initialImages?: { name: string; data: string }[];
  onSave: (note: string, images: { name: string; data: string }[]) => void;
  onClose: () => void;
}

export function NotesEditor({
  chapterId,
  chapterName,
  initialNote,
  initialImages = [],
  onSave,
  onClose
}: NotesEditorProps) {
  const { darkMode: dm } = useContext(ThemeContext);
  const T = dm ? {
    card: "bg-zinc-900 border-zinc-800",
    text: "text-stone-100",
    textSec: "text-zinc-400",
    input: "bg-zinc-800 border-zinc-700 text-stone-100 focus:border-amber-500",
    btn: "bg-zinc-800 hover:bg-zinc-700 text-stone-200 border-zinc-700",
    toolbar: "bg-zinc-850 border-zinc-800"
  } : {
    card: "bg-white border-stone-200",
    text: "text-stone-900",
    textSec: "text-stone-600",
    input: "bg-stone-50 border-stone-200 text-stone-900 focus:border-amber-600",
    btn: "bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200",
    toolbar: "bg-stone-100 border-stone-200"
  };

  const [note, setNote] = useState(initialNote);
  const [images, setImages] = useState<{ name: string; data: string }[]>(initialImages);
  const [activeTab, setActiveTab] = useState<"write" | "preview">("write");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Markdown Toolbar Formatting helpers
  const insertText = (before: string, after: string = "") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selection = note.substring(start, end);
    const replacement = before + (selection || "text") + after;
    const updated = note.substring(0, start) + replacement + note.substring(end);
    setNote(updated);

    // reset cursor position
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + before.length, start + before.length + (selection || "text").length);
    }, 10);
  };

  // Convert files to base64
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === "string") {
        setImages((prev) => [
          ...prev,
          { name: file.name, data: event.target!.result as string }
        ]);
      }
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  // Export Notes to Markdown
  const exportAsMd = () => {
    const title = chapterName.replace(/[^a-zA-Z0-9]/g, "_");
    const content = `# Notes: ${chapterName}\n\n${note}\n\n${
      images.length > 0 ? "## Handwritten Attachments Included\n(Refer to Revision app)" : ""
    }`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `${title}_RevisionNotes.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Basic regex previewer of markdown tags to render safely
  const renderFormattedPreview = (txt: string) => {
    if (!txt.trim()) return <span className="italic text-stone-400">Blank note. Start typing...</span>;
    const lines = txt.split("\n");
    return (
      <div className="space-y-2 text-xs md:text-sm leading-relaxed text-stone-800 dark:text-zinc-300">
        {lines.map((line, li) => {
          // Check for header
          if (line.startsWith("# ")) {
            return <h1 key={li} className="text-sm font-black border-b pb-1 text-stone-900 dark:text-stone-100">{line.substring(2)}</h1>;
          }
          if (line.startsWith("## ")) {
            return <h2 key={li} className="text-xs font-bold text-stone-900 dark:text-stone-100 mt-2">{line.substring(3)}</h2>;
          }
          // Check for lists
          if (line.startsWith("- ") || line.startsWith("* ")) {
            return <li key={li} className="list-disc ml-4">{line.substring(2)}</li>;
          }
          // Paragraph formatting for bold/italics
          const formatted = line
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/\*(.*?)\*/g, "<em>$1</em>")
            .replace(/`(.*?)`/g, "<code class='bg-stone-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-rose-600 font-mono text-xs'>$1</code>");

          // Sanitize the formatted HTML strictly to safe text-formatting elements and classes (CWE-79)
          const cleanHtml = DOMPurify.sanitize(formatted, {
            ALLOWED_TAGS: ["strong", "em", "code", "span", "b", "i"],
            ALLOWED_ATTR: ["class"]
          });

          return (
            <p 
              key={li} 
              dangerouslySetInnerHTML={{ __html: cleanHtml }} 
              className="min-h-[1rem]"
            />
          );
        })}
      </div>
    );
  };

  return (
    <div id="notes-editor-bg" className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className={`w-full max-w-xl rounded-2xl border p-5 shadow-2xl flex flex-col ${T.card} relative max-h-[90vh]`}>
        <div className="flex justify-between items-start pb-2 border-b border-stone-100 dark:border-zinc-800">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wide">Structured Draft Notebook</span>
            <h3 className={`text-sm md:text-base font-bold ${T.text} max-w-[280px] md:max-w-md truncate`}>
              {chapterName}
            </h3>
          </div>
          <button 
            onClick={() => onSave(note, images)}
            className="text-xs font-bold bg-amber-600 text-white border-none rounded-lg px-3 py-1.5 hover:bg-amber-700 transition"
          >
            Save & Close
          </button>
        </div>

        {/* Notes Editor Toolbar */}
        <div className="flex gap-2 items-center justify-between py-2 border-b border-stone-100 dark:border-zinc-800 flex-wrap">
          <div className="flex gap-1.5 items-center">
            <button 
              onClick={() => setActiveTab("write")} 
              className={`p-1.5 rounded flex items-center gap-1.5 text-xs font-semibold ${activeTab === "write" ? "bg-amber-500/10 text-amber-600 border border-amber-500/30" : "text-stone-400 dark:text-zinc-500"}`}
            >
              <Edit size={14} /> Write
            </button>
            <button 
              onClick={() => setActiveTab("preview")} 
              className={`p-1.5 rounded flex items-center gap-1.5 text-xs font-semibold ${activeTab === "preview" ? "bg-amber-500/10 text-amber-600 border border-amber-500/30" : "text-stone-400 dark:text-zinc-500"}`}
            >
              <Eye size={14} /> Preview
            </button>
          </div>

          {activeTab === "write" && (
            <div className="flex items-center gap-1.5">
              <button onClick={() => insertText("**", "**")} className="p-1 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded font-bold text-stone-500 dark:text-zinc-400 text-xs flex items-center justify-center w-6 h-6 border dark:border-zinc-800" title="Bold">
                <Bold size={12} />
              </button>
              <button onClick={() => insertText("*", "*")} className="p-1 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded italic text-stone-500 dark:text-zinc-400 text-xs flex items-center justify-center w-6 h-6 border dark:border-zinc-800" title="Italic">
                <Italic size={12} />
              </button>
              <button onClick={() => insertText("- ")} className="p-1 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded text-stone-500 dark:text-zinc-400 text-xs flex items-center justify-center w-6 h-6 border dark:border-zinc-800" title="Bullet List">
                <List size={12} />
              </button>
              <button onClick={() => insertText("## ")} className="p-1 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded font-bold text-stone-500 dark:text-zinc-400 text-xs flex items-center justify-center px-1 h-6 border dark:border-zinc-800" title="Section title">
                H2
              </button>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button 
              onClick={exportAsMd} 
              className="p-1.5 hover:bg-stone-100 dark:hover:bg-zinc-800 rounded text-stone-500 dark:text-zinc-400 border border-stone-200 dark:border-zinc-850 flex items-center gap-1 text-[10px] font-bold uppercase transition"
              title="Download Notebook backup"
            >
              <Download size={12} /> Ex. Markdown
            </button>
          </div>
        </div>

        {/* Content Box */}
        <div className="flex-1 min-h-[220px] max-h-[300px] overflow-y-auto py-3">
          {activeTab === "write" ? (
            <textarea
              ref={textareaRef}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Jot down formulas, concepts, or mnemonics here... Supports raw tags e.g. **bolding**, - lists, or ## sections."
              className={`w-full h-full min-h-[200px] resize-none outline-none border rounded-xl p-3 text-xs md:text-sm leading-relaxed ${T.input}`}
            />
          ) : (
            <div className="p-3 border dark:border-zinc-800 rounded-xl min-h-[200px] bg-stone-50/50 dark:bg-zinc-850">
              {renderFormattedPreview(note)}
            </div>
          )}
        </div>

        {/* Image Attachments section */}
        <div className="border-t border-stone-100 dark:border-zinc-800 pt-3 mt-2">
          <div className="flex justify-between items-center mb-2">
            <span className="text-[10px] uppercase font-bold text-stone-500 dark:text-zinc-500 tracking-wide">Handwritten Notebook Uploads ({images.length})</span>
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase bg-transparent border-none cursor-pointer hover:underline"
            >
              <Image size={12} /> Attach Photo
            </button>
            <input 
              ref={fileInputRef} 
              type="file" 
              accept="image/*" 
              onChange={handlePhotoUpload} 
              className="hidden" 
            />
          </div>

          {images.length === 0 ? (
            <p className="text-[10px] text-stone-400 dark:text-zinc-600 italic">No attachments connected. Click Attach Photo to back up notebook snapshots.</p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <div key={idx} className="relative w-16 h-16 rounded-xl overflow-hidden border dark:border-zinc-800 flex-shrink-0 bg-stone-100 group shadow-sm flex items-center justify-center">
                  <img src={img.data} alt={img.name} className="w-full h-full object-cover" />
                  <button 
                    onClick={() => removePhoto(idx)}
                    className="absolute top-1 right-1 bg-black/60 rounded-full p-1 border-none text-rose-500 hover:text-rose-400 cursor-pointer transition opacity-90"
                    title="Remove attachment"
                  >
                    <Trash size={10} fill="currentColor" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bottom indicators */}
        <div className="flex justify-end gap-2 pt-3 mt-2 border-t border-stone-100 dark:border-zinc-850">
          <button 
            onClick={onClose}
            className="text-xs font-semibold px-4 py-2 border rounded-xl hover:bg-stone-50 dark:hover:bg-zinc-800 transition"
            style={{ color: T.textSec, background: "none" }}
          >
            Cancel Draft
          </button>
        </div>
      </div>
    </div>
  );
}

// Global Notebook Search Drawer Component to overlay anytime
interface GlobalSearchProps {
  topicData: Record<string, TopicData>;
  chapterNames: Record<string, string>;
  onSelectChapter: (id: string) => void;
  onClose: () => void;
}

export function GlobalNotesSearch({
  topicData,
  chapterNames,
  onSelectChapter,
  onClose
}: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const { darkMode: dm } = useContext(ThemeContext);
  
  const searchResults = Object.entries(topicData)
    .filter(([_, data]) => data.note && data.note.toLowerCase().includes(query.toLowerCase()))
    .map(([id, data]) => ({
      id,
      name: chapterNames[id] || "Untitled Chapter",
      note: data.note || ""
    }));

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-md flex justify-end z-50 animate-fade-in text-xs md:text-sm">
      <div className="w-full max-w-sm bg-white dark:bg-zinc-900 border-l border-stone-200 dark:border-zinc-800 p-5 flex flex-col h-full shadow-2xl animate-slide-left">
        <div className="flex justify-between items-center pb-3 border-b dark:border-zinc-800 mb-4">
          <div>
            <h4 className="text-sm font-bold text-stone-900 dark:text-stone-50">Global Note Tracer</h4>
            <span className="text-[10px] text-stone-400 dark:text-zinc-500 uppercase tracking-wider font-semibold">Traverse cross-subject notebook files</span>
          </div>
          <button onClick={onClose} className="text-xs font-bold text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 py-1 px-2.5 rounded hover:bg-stone-100 dark:hover:bg-zinc-800">Close</button>
        </div>

        {/* Input Bar */}
        <div className="relative mb-3">
          <input 
            value={query} 
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search keywords, formulas, mnemonics..." 
            className="w-full bg-stone-50 dark:bg-zinc-850 dark:text-zinc-100 outline-none border border-stone-200 dark:border-zinc-800 rounded-xl py-2 px-3 pl-9 placeholder-stone-400 focus:border-amber-500"
          />
          <Search size={14} className="absolute left-3 top-3 text-stone-400" />
        </div>

        {/* Results Stream */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {searchResults.length === 0 ? (
            <div className="py-12 italic text-stone-400 dark:text-zinc-500 text-center text-xs">
              {query ? `No folder matches found for "${query}"` : "Input search query above to traverse active revision draft summaries."}
            </div>
          ) : (
            searchResults.map((res) => (
              <div 
                key={res.id} 
                onClick={() => { onSelectChapter(res.id); onClose(); }}
                className="p-3 border border-stone-100 dark:border-zinc-800 hover:border-amber-500 dark:hover:border-amber-450 rounded-xl cursor-pointer hover:bg-stone-50 dark:hover:bg-zinc-850 transition"
              >
                <div className="font-bold text-[11px] text-stone-800 dark:text-zinc-200 pb-1.5 mb-1.5 border-b dark:border-zinc-800">
                  {res.name}
                </div>
                <p className="text-[11px] text-stone-500 dark:text-zinc-400 line-clamp-3 leading-relaxed italic select-none">
                  "...{res.note}..."
                </p>
                <span className="text-[9px] text-amber-600 font-bold block text-right mt-1 hover:underline">Edit Notes →</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
