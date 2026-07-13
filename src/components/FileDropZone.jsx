import { useRef, useState } from 'react';

export default function FileDropZone({ file, onChange, currentFileName, accept }) {
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  function handleFiles(fileList) {
    const picked = fileList?.[0];
    if (picked) onChange(picked);
  }

  const displayName = file ? file.name : currentFileName;

  return (
    <div
      onClick={() => inputRef.current.click()}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        handleFiles(e.dataTransfer.files);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') inputRef.current.click();
      }}
      style={{
        border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border-strong)'}`,
        borderRadius: 'var(--radius)',
        background: dragOver ? 'var(--accent-soft)' : 'var(--surface-2)',
        padding: '20px 16px',
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'background 0.12s ease, border-color 0.12s ease',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        style={{ display: 'none' }}
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
        <UploadIcon />
      </div>
      {displayName ? (
        <div>
          <div style={{ fontWeight: 600, fontSize: 14, wordBreak: 'break-word' }}>{displayName}</div>
          <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
            Tap to choose a different file
          </div>
        </div>
      ) : (
        <div>
          <div style={{ fontWeight: 600, fontSize: 14.5 }}>Drag a file here, or tap to choose one</div>
          <div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>
            PDF, Word, PowerPoint, images — anything
          </div>
        </div>
      )}
    </div>
  );
}

function UploadIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="1.8">
      <path d="M12 15V4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 8l4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
