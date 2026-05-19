import { useState } from 'react';
import './CodeView.css';

interface CodeViewProps {
  code: string;
  isStreaming?: boolean;
}

export function CodeView({ code, isStreaming = false }: CodeViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (isStreaming) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-panel">
      <div className="panel-header">
        <h3>코드</h3>
        <button
          className="btn-copy"
          onClick={handleCopy}
          disabled={isStreaming}
          title={isStreaming ? '생성이 완료될 때까지 복사할 수 없습니다' : '클립보드에 복사'}
        >
          {copied ? '복사됨!' : '복사'}
        </button>
      </div>
      <pre className={`code-block ${isStreaming ? 'code-block--streaming' : ''}`}>
        <code>{code}</code>
        {isStreaming && <span className="streaming-cursor" />}
      </pre>
    </div>
  );
}
