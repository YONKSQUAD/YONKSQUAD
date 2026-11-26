import { useRef, useState } from 'react';
import { renderMarkdown } from '../lib/markdown.js';
import MediaPicker from './MediaPicker.jsx';

const TOOLS = [
  { label: 'B', title: 'Negrita', wrap: ['**', '**'], ph: 'texto' },
  { label: 'I', title: 'Cursiva', wrap: ['*', '*'], ph: 'texto' },
  { label: 'H2', title: 'Subtítulo', line: '## ', ph: 'Subtítulo' },
  { label: '• Lista', title: 'Lista', line: '- ', ph: 'elemento' },
  { label: '❝ Cita', title: 'Cita', line: '> ', ph: 'cita' },
  { label: 'Enlace', title: 'Enlace', wrap: ['[', '](https://)'], ph: 'texto del enlace' },
];

/** Editor Markdown con barra de herramientas sencilla y vista previa segura. */
export default function MarkdownEditor({ id, value, onChange, label = 'Contenido' }) {
  const ref = useRef(null);
  const [view, setView] = useState('edit');
  const [picking, setPicking] = useState(false);

  const insert = (tool) => {
    const ta = ref.current;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const sel = value.slice(start, end) || tool.ph;
    let text;
    if (tool.line) {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      text = value.slice(0, lineStart) + tool.line + value.slice(lineStart, start) + (value.slice(start, end) || (start === lineStart ? tool.ph : '')) + value.slice(end);
    } else {
      text = value.slice(0, start) + tool.wrap[0] + sel + tool.wrap[1] + value.slice(end);
    }
    onChange(text);
    requestAnimationFrame(() => ta.focus());
  };
  const insertImage = (m) => {
    const ta = ref.current;
    const pos = ta?.selectionStart ?? value.length;
    const md = `\n![${(m.alt_text || '').replace(/[[\]]/g, '')}](${m.public_url})\n`;
    onChange(value.slice(0, pos) + md + value.slice(pos));
    setPicking(false);
  };

  return (
    <div className="md-editor">
      <div className="md-head">
        <label htmlFor={id} className="field-label">{label} (Markdown)</label>
        <div className="tabs" role="tablist">
          <button type="button" role="tab" className="tab" aria-selected={view === 'edit'} onClick={() => setView('edit')}>Escribir</button>
          <button type="button" role="tab" className="tab" aria-selected={view === 'split'} onClick={() => setView('split')}>Lado a lado</button>
          <button type="button" role="tab" className="tab" aria-selected={view === 'preview'} onClick={() => setView('preview')}>Vista previa</button>
        </div>
      </div>
      {view !== 'preview' && (
        <div className="md-toolbar" role="toolbar" aria-label="Formato">
          {TOOLS.map((t) => <button key={t.label} type="button" className="btn btn-sm" title={t.title} aria-label={t.title} onClick={() => insert(t)}>{t.label}</button>)}
          <button type="button" className="btn btn-sm" onClick={() => setPicking((p) => !p)} aria-expanded={picking}>Imagen</button>
        </div>
      )}
      {picking && <div className="md-picker"><MediaPicker label="Insertar imagen de la biblioteca" value={null} onChange={(m) => m && insertImage(m)} changeLabel="Elegir o subir" /></div>}
      <div className={`md-body is-${view}`}>
        {view !== 'preview' && <textarea id={id} ref={ref} className="textarea md-text" value={value} onChange={(e) => onChange(e.target.value)} rows={16} spellCheck="true" />}
        {view !== 'edit' && <div className="md-preview prose" aria-label="Vista previa" dangerouslySetInnerHTML={{ __html: renderMarkdown(value) || '<p><em>Nada que previsualizar.</em></p>' }} />}
      </div>
    </div>
  );
}
