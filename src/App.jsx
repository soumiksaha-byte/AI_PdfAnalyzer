import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Check,
  CheckCheck,
  ChevronRight,
  CloudUpload,
  Copy,
  FileText,
  Lightbulb,
  LockKeyhole,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';

const API_ROOT = '/api/pdf';

const PROMPTS = [
  {
    icon: BookOpen,
    title: 'Give me the gist',
    detail: 'Summarize the key ideas',
    question: 'Summarize this PDF in five concise bullet points.',
  },
  {
    icon: Lightbulb,
    title: 'Find the takeaways',
    detail: 'Surface the main conclusions',
    question: 'What are the main conclusions or recommendations in this PDF?',
  },
  {
    icon: MessageSquareText,
    title: 'Ask a specific question',
    detail: 'Get a focused answer',
    question: 'What are the most important dates, figures, or deadlines in this PDF?',
  },
];

async function readResponse(response) {
  const body = await response.text();
  if (!body) return {};

  try {
    return JSON.parse(body);
  } catch {
    return { message: body.startsWith('<') ? '' : body.slice(0, 400) };
  }
}

function getApiError(payload, fallback) {
  return payload?.details || payload?.error || payload?.message || fallback;
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'PDF document';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function EmptyState({ hasDocument, onChooseFile, onAsk }) {
  return (
    <div className={`empty-state ${hasDocument ? '' : 'empty-state-no-document'}`}>
      <div className="illustration" aria-hidden="true">
        <div className="illustration-orbit orbit-one" />
        <div className="illustration-orbit orbit-two" />
        <div className="illustration-paper">
          <div className="paper-fold" />
          <span className="paper-line line-wide" />
          <span className="paper-line" />
          <span className="paper-line line-short" />
          <span className="paper-highlight" />
          <span className="paper-line line-wide bottom-line" />
        </div>
        <div className="illustration-sparkle"><Sparkles size={18} strokeWidth={2.2} /></div>
        <div className="illustration-check"><Check size={15} strokeWidth={2.7} /></div>
      </div>

      <span className="eyebrow empty-eyebrow">
        {hasDocument ? 'DOCUMENT READY' : 'YOUR PDF, MADE CLEAR'}
      </span>
      <h2>
        {hasDocument ? (
          <>What would you like<br className="desktop-break" /> to know?</>
        ) : (
          <>Bring your PDF.<br className="desktop-break" /> Get to the point.</>
        )}
      </h2>
      <p className="empty-description">
        {hasDocument
          ? 'Ask a question in your own words. Answers are generated from your document and include source pages when available.'
          : 'Upload a document to start a conversation. Ask naturally and get answers grounded in what it actually says.'}
      </p>

      {hasDocument ? (
        <div className="prompt-grid">
          {PROMPTS.map(({ icon: Icon, title, detail, question }) => (
            <button className="prompt-card" key={title} onClick={() => onAsk(question)}>
              <span className="prompt-icon"><Icon size={18} strokeWidth={1.9} /></span>
              <span className="prompt-copy">
                <strong>{title}</strong>
                <span>{detail}</span>
              </span>
              <ArrowRight className="prompt-arrow" size={16} />
            </button>
          ))}
        </div>
      ) : (
        <button className="empty-upload-button" onClick={onChooseFile}>
          <CloudUpload size={17} />
          Choose a PDF
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}

function SourceList({ sources, fallbackName }) {
  if (!Array.isArray(sources) || sources.length === 0) return null;

  return (
    <div className="sources-block">
      <div className="sources-heading">
        <span className="sources-heading-icon"><ShieldCheck size={14} /></span>
        <span>Sources</span>
        <span className="sources-count">{sources.length}</span>
      </div>
      <div className="source-list">
        {sources.map((source, index) => {
          const name = source?.file_name || source?.fileName || fallbackName || 'Uploaded PDF';
          const page = source?.page_number ?? source?.pageNumber;
          return (
            <span className="source-pill" key={`${name}-${page ?? index}-${index}`} title={name}>
              <FileText size={13} />
              <span className="source-name">{name}</span>
              {page !== undefined && page !== null && page !== '' && (
                <span className="source-page">p. {page}</span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function App() {
  const fileInputRef = useRef(null);
  const composerRef = useRef(null);
  const chatBodyRef = useRef(null);

  const [documentInfo, setDocumentInfo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  useEffect(() => {
    const container = chatBodyRef.current;
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages, asking]);

  function openFilePicker() {
    if (!uploading) fileInputRef.current?.click();
  }

  async function uploadFile(file) {
    if (!file) return;
    setUploadError('');

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setUploadError('That file is not a PDF. Choose a .pdf file to continue.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setUploading(true);

    try {
      const response = await fetch(`${API_ROOT}/upload`, {
        method: 'POST',
        body: formData,
      });
      const payload = await readResponse(response);
      if (!response.ok) {
        throw new Error(getApiError(payload, `Upload failed (${response.status}). Please try again.`));
      }

      const documentId = payload.document_id || payload.documentId || payload.id;
      if (!documentId) {
        throw new Error('The upload finished, but the server did not return a document ID. Please try again.');
      }

      setDocumentInfo({
        id: String(documentId),
        fileName: payload.filename || file.name,
        size: file.size,
      });
      setMessages([]);
      setDraft('');
    } catch (error) {
      setUploadError(error.message || 'We could not upload this PDF. Please try again.');
    } finally {
      setUploading(false);
    }
  }

  function handleFileInputChange(event) {
    const file = event.currentTarget.files?.[0];
    if (file) uploadFile(file);
    event.currentTarget.value = '';
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  async function askQuestion(question = draft) {
    const text = question.trim();
    if (!text || !documentInfo?.id || asking || uploading) return;

    const userMessage = { id: `${Date.now()}-user`, role: 'user', text };
    setMessages((current) => [...current, userMessage]);
    setDraft('');
    setAsking(true);

    try {
      const response = await fetch(`${API_ROOT}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text, documentId: documentInfo.id }),
      });
      const payload = await readResponse(response);
      if (!response.ok) {
        throw new Error(getApiError(payload, `We couldn't get an answer (${response.status}). Please try again.`));
      }

      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-assistant`,
          role: 'assistant',
          text: payload.answer || 'The PDF did not return an answer for this question.',
          sources: payload.sources || [],
        },
      ]);
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `${Date.now()}-error`,
          role: 'error',
          text: error.message || 'Something went wrong while asking your question. Please try again.',
        },
      ]);
    } finally {
      setAsking(false);
      window.setTimeout(() => composerRef.current?.focus(), 0);
    }
  }

  function clearConversation() {
    setMessages([]);
    setDraft('');
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!uploading) setDragging(true);
  }

  function handleDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false);
  }

  async function copyAnswer(message) {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId(''), 1600);
    } catch {
      setCopiedId('');
    }
  }

  const hasDocument = Boolean(documentInfo?.id);
  const composerDisabled = !hasDocument || asking || uploading;

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="DocuScope home">
          <span className="brand-mark">
            <FileText size={20} strokeWidth={1.9} />
            <Sparkles className="brand-sparkle" size={10} strokeWidth={2.5} />
          </span>
          <span className="brand-copy">
            <span className="brand-name">docu<span>scope</span></span>
            <span className="brand-tagline">AI PDF ANALYZER</span>
          </span>
        </a>

        <nav className="top-nav" aria-label="Main navigation">
          <a className="nav-link nav-link-active" href="#workspace">Workspace</a>
          <a className="nav-link" href="#how-it-works">How it works</a>
        </nav>

        <div className="topbar-right">
          <span className="powered-by"><span className="powered-dot" /> PDF assistant</span>
          <span className="topbar-avatar" aria-label="Your workspace">S</span>
        </div>
      </header>

      <main className="app-shell" id="top">
        <section className="intro-row">
          <div className="intro-copy">
            <div className="eyebrow intro-eyebrow">
              <span className="eyebrow-sparkle"><Sparkles size={13} /></span>
              YOUR DOCUMENT WORKSPACE
              <span className="eyebrow-divider">/</span>
              <span className="eyebrow-muted">ASK. UNDERSTAND. CITE.</span>
            </div>
            <h1>Make every PDF <span>make sense.</span></h1>
            <p>Upload a document, ask what matters, and find the answer with its source.</p>
          </div>
          <div className="intro-note">
            <div className="intro-note-icon"><ShieldCheck size={19} strokeWidth={1.8} /></div>
            <div>
              <strong>Answers with context</strong>
              <span>Explore your document one question at a time.</span>
            </div>
            <div className="intro-note-mark" aria-hidden="true"><span /><span /><span /></div>
          </div>
        </section>

        {uploadError && (
          <div className="error-banner" role="alert">
            <AlertCircle size={17} />
            <span>{uploadError}</span>
            <button type="button" aria-label="Dismiss upload error" onClick={() => setUploadError('')}>
              <X size={16} />
            </button>
          </div>
        )}

        <section className="workspace-grid" id="workspace" aria-label="PDF analysis workspace">
          <aside className="document-panel surface">
            <div className="panel-heading">
              <div>
                <span className="eyebrow panel-eyebrow">YOUR WORKSPACE</span>
                <h2>Document</h2>
              </div>
              <span className="document-count">{hasDocument ? '01' : '—'}</span>
            </div>

            {hasDocument ? (
              <div
                className={`file-card ${uploading ? 'file-card-uploading' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="file-card-top">
                  <div className="file-type-icon"><FileText size={20} strokeWidth={1.8} /></div>
                  <span className="file-ready"><span className="status-dot" />{uploading ? 'Replacing…' : 'Ready to explore'}</span>
                </div>
                <strong className="file-name" title={documentInfo.fileName}>{documentInfo.fileName}</strong>
                <span className="file-meta">PDF <span>·</span> {formatSize(documentInfo.size)}</span>
                <div className="file-card-rule" />
                <button className="replace-file-button" onClick={openFilePicker} disabled={uploading}>
                  {uploading ? <span className="mini-spinner" /> : <Upload size={15} />}
                  {uploading ? 'Uploading new PDF' : 'Replace document'}
                </button>
              </div>
            ) : (
              <div
                className={`upload-dropzone ${dragging ? 'upload-dropzone-active' : ''} ${uploading ? 'upload-dropzone-loading' : ''}`}
                role="button"
                tabIndex={uploading ? -1 : 0}
                aria-label="Choose a PDF or drop it here"
                onClick={openFilePicker}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openFilePicker();
                  }
                }}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="dropzone-icon">
                  {uploading ? <span className="drop-spinner" /> : <CloudUpload size={22} strokeWidth={1.8} />}
                </div>
                <strong>{uploading ? 'Reading your PDF…' : dragging ? 'Drop it right here' : 'Add a PDF to begin'}</strong>
                <span>{uploading ? 'This can take a few moments' : 'Drag and drop, or browse files'}</span>
                {!uploading && <span className="dropzone-browse">Browse files <ArrowRight size={13} /></span>}
                <span className="dropzone-format">PDF files only</span>
              </div>
            )}

            <div className="panel-divider" />

            <div className="how-section" id="how-it-works">
              <div className="section-title-row">
                <span className="eyebrow panel-eyebrow">A SIMPLE WORKFLOW</span>
                <Sparkles size={14} className="section-sparkle" />
              </div>
              <div className="workflow-list">
                <div className="workflow-item">
                  <span className="workflow-number">01</span>
                  <div><strong>Upload once</strong><span>Start with any PDF file.</span></div>
                </div>
                <div className="workflow-item">
                  <span className="workflow-number">02</span>
                  <div><strong>Ask naturally</strong><span>Questions work better than keywords.</span></div>
                </div>
                <div className="workflow-item">
                  <span className="workflow-number">03</span>
                  <div><strong>Check the source</strong><span>Review page references with each answer.</span></div>
                </div>
              </div>
            </div>

            <div className="grounding-note">
              <span className="grounding-icon"><LockKeyhole size={14} /></span>
              <span>Answers are based on the PDF you uploaded.</span>
            </div>
          </aside>

          <section className="chat-panel surface" aria-label="Ask questions about your PDF">
            <div className="chat-header">
              <div className="chat-header-title">
                <span className="assistant-avatar"><Sparkles size={17} strokeWidth={2} /></span>
                <div>
                  <span className="eyebrow panel-eyebrow">PDF ASSISTANT</span>
                  <strong>{hasDocument ? documentInfo.fileName : 'Start a conversation'}</strong>
                </div>
              </div>
              <div className="chat-header-actions">
                {hasDocument && <span className="ready-label"><span className="status-dot" /> Ready</span>}
                {messages.length > 0 && (
                  <button className="icon-button" type="button" onClick={clearConversation} disabled={asking} title="Clear conversation" aria-label="Clear conversation">
                    <RotateCcw size={16} />
                  </button>
                )}
              </div>
            </div>

            <div className={`chat-body ${messages.length === 0 ? 'chat-body-empty' : ''}`} ref={chatBodyRef}>
              {messages.length === 0 ? (
                <EmptyState hasDocument={hasDocument} onChooseFile={openFilePicker} onAsk={askQuestion} />
              ) : (
                <div className="conversation-list">
                  {messages.map((message) => (
                    message.role === 'user' ? (
                      <div className="user-message-row" key={message.id}>
                        <div className="user-bubble">{message.text}</div>
                        <div className="user-avatar">S</div>
                      </div>
                    ) : (
                      <div className={`assistant-message-row ${message.role === 'error' ? 'assistant-message-error' : ''}`} key={message.id}>
                        <div className="assistant-message-icon">
                          {message.role === 'error' ? <AlertCircle size={17} /> : <Sparkles size={16} />}
                        </div>
                        <div className="answer-column">
                          <div className="answer-label-row">
                            <span className="answer-label">{message.role === 'error' ? 'COULD NOT ANSWER' : 'ANSWER'}</span>
                            {message.role !== 'error' && <span className="answer-grounded"><ShieldCheck size={13} /> From your PDF</span>}
                          </div>
                          <div className="answer-card">
                            <p>{message.text}</p>
                            {message.role !== 'error' && <SourceList sources={message.sources} fallbackName={documentInfo?.fileName} />}
                          </div>
                          {message.role !== 'error' && (
                            <button className="copy-answer" type="button" onClick={() => copyAnswer(message)}>
                              {copiedId === message.id ? <CheckCheck size={14} /> : <Copy size={14} />}
                              {copiedId === message.id ? 'Copied' : 'Copy answer'}
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  ))}
                  {asking && (
                    <div className="assistant-message-row typing-row" aria-live="polite">
                      <div className="assistant-message-icon"><Sparkles size={16} /></div>
                      <div className="typing-content">
                        <span>Looking through your PDF</span>
                        <span className="typing-dots"><i /><i /><i /></span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="composer-area">
              <form className={`composer ${composerDisabled ? 'composer-disabled' : ''}`} onSubmit={(event) => { event.preventDefault(); askQuestion(); }}>
                <textarea
                  ref={composerRef}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault();
                      askQuestion();
                    }
                  }}
                  placeholder={hasDocument ? 'Ask anything about this PDF…' : 'Upload a PDF to ask a question'}
                  aria-label="Your question"
                  disabled={composerDisabled}
                  rows={1}
                />
                <button className="send-button" type="submit" disabled={composerDisabled || !draft.trim()} aria-label="Send question" title="Send question">
                  <ArrowUp size={19} strokeWidth={2.2} />
                </button>
              </form>
              <div className="composer-footer">
                <span><Sparkles size={12} /> Answers may miss details. Check source pages when available.</span>
                <span className="keyboard-hint"><kbd>ENTER</kbd><span>to ask</span></span>
              </div>
            </div>
          </section>
        </section>

        <footer className="page-footer">
          <span><span className="footer-mark"><FileText size={13} /></span> DocuScope <span className="footer-dot">·</span> PDF intelligence, made simple</span>
          <span className="footer-right">Built for curious readers <Sparkles size={13} /></span>
        </footer>
      </main>

      <input
        ref={fileInputRef}
        className="visually-hidden"
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileInputChange}
        tabIndex={-1}
        aria-hidden="true"
      />
    </div>
  );
}

export default App;
