'use client';

import { useRef } from 'react';
import CodeMirror, { ReactCodeMirrorRef } from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { javascript } from '@codemirror/lang-javascript';
import { StreamLanguage } from '@codemirror/language';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView } from '@codemirror/view';

/**
 * HCL language mode via StreamLanguage (compatible with CodeMirror 6 via the
 * @codemirror/language StreamLanguage adapter).
 * This provides keyword, string, number, comment, and operator highlighting.
 */
const hclLanguage = StreamLanguage.define({
  name: 'hcl',
  startState: () => ({ inString: false, inComment: false }),
  token(stream, state: { inString: boolean; inComment: boolean }) {
    if (state.inComment) {
      if (stream.skipTo('*/')) { stream.match('*/'); state.inComment = false; }
      else stream.skipToEnd();
      return 'comment';
    }
    if (state.inString) {
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '"' && stream.peek() !== '"') { state.inString = false; break; }
        if (ch === '\\') stream.next();
      }
      return 'string';
    }
    if (stream.match('//') || stream.match('#')) { stream.skipToEnd(); return 'comment'; }
    if (stream.match('/*')) { state.inComment = true; return 'comment'; }
    if (stream.match('"')) { state.inString = true; return 'string'; }
    if (stream.match(/^-?\d+(\.\d+)?/)) return 'number';
    if (stream.match(/^(true|false|null)\b/)) return 'atom';
    if (stream.match(/^(variable|locals|resource|data|output|module|provider|terraform|job|group|task|service|constraint|affinity|spread|network|port|artifact|template|volume|mount|lifecycle|update|migrate|reschedule|restart|check|connect|sidecar_service|sidecar_task|proxy|expose|upstreams)\b/)) return 'keyword';
    if (stream.match(/^[a-zA-Z_][a-zA-Z0-9_-]*/)) return 'variable';
    if (stream.match(/^[={}[\],()]/)) return 'operator';
    stream.next();
    return null;
  },
});

export type CodeLanguage = 'hcl' | 'json' | 'javascript' | 'text';

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: CodeLanguage;
  readOnly?: boolean;
  height?: string;
  minHeight?: string;
  placeholder?: string;
  theme?: 'dark' | 'light';
  className?: string;
}

const lightTheme = EditorView.theme({
  '&': {
    background: 'rgba(248,247,255,0.6)',
    color: '#1e1b4b',
    borderRadius: '10px',
    fontSize: '0.8125rem',
    fontFamily: 'var(--font-jbmono, monospace)',
  },
  '.cm-content': { padding: '12px 0' },
  '.cm-line': { padding: '0 16px' },
  '.cm-gutters': {
    background: 'rgba(240,237,255,0.6)',
    border: 'none',
    borderRight: '1px solid rgba(124,58,237,0.1)',
    borderRadius: '10px 0 0 10px',
    color: 'rgba(124,58,237,0.4)',
    fontSize: '0.75rem',
  },
  '.cm-cursor': { borderLeftColor: '#7c3aed' },
  '&.cm-focused .cm-cursor': { borderLeftColor: '#7c3aed' },
  '.cm-selectionBackground, ::selection': { background: 'rgba(124,58,237,0.15) !important' },
  '.cm-activeLine': { background: 'rgba(124,58,237,0.04)' },
  '.cm-activeLineGutter': { background: 'rgba(124,58,237,0.06)' },
}, { dark: false });

function getExtensions(language: CodeLanguage) {
  const base = [EditorView.lineWrapping];
  switch (language) {
    case 'hcl': return [...base, hclLanguage];
    case 'json': return [...base, json()];
    case 'javascript': return [...base, javascript()];
    default: return base;
  }
}

export default function CodeEditor({
  value,
  onChange,
  language = 'hcl',
  readOnly = false,
  height = '400px',
  minHeight,
  placeholder,
  theme = 'light',
  className,
}: CodeEditorProps) {
  const ref = useRef<ReactCodeMirrorRef>(null);

  return (
    <div
      className={className}
      style={{
        border: '1px solid rgba(124,58,237,0.18)',
        borderRadius: '10px',
        overflow: 'hidden',
        boxShadow: '0 2px 16px rgba(124,58,237,0.06)',
      }}
    >
      <CodeMirror
        ref={ref}
        value={value}
        height={height}
        minHeight={minHeight}
        readOnly={readOnly}
        editable={!readOnly}
        placeholder={placeholder}
        theme={theme === 'dark' ? oneDark : lightTheme}
        extensions={getExtensions(language)}
        onChange={onChange}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          bracketMatching: true,
          closeBrackets: !readOnly,
          autocompletion: !readOnly,
          highlightActiveLine: !readOnly,
          highlightActiveLineGutter: !readOnly,
          indentOnInput: !readOnly,
        }}
      />
    </div>
  );
}

/** Detect language from file extension */
export function detectLanguage(filename: string): CodeLanguage {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'hcl' || ext === 'nomad' || ext === 'tf') return 'hcl';
  if (ext === 'json') return 'json';
  if (ext === 'js' || ext === 'ts' || ext === 'mjs') return 'javascript';
  return 'text';
}
