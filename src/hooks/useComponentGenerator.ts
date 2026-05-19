import { useState, useCallback } from 'react';
import type { GeneratedComponent, Provider } from '../types';

interface UseComponentGeneratorReturn {
  components: GeneratedComponent[];
  isLoading: boolean;
  error: string | null;
  generate: (prompt: string, apiKey: string | undefined, provider: Provider) => Promise<void>;
  removeComponent: (id: string) => void;
  clearAll: () => void;
}

export function useComponentGenerator(): UseComponentGeneratorReturn {
  const [components, setComponents] = useState<GeneratedComponent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (prompt: string, apiKey: string | undefined, provider: Provider) => {
    setIsLoading(true);
    setError(null);

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, ...(apiKey && { apiKey }), provider, stream: true }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to generate component');
      }

      if (!res.body) {
        throw new Error('Response body is null');
      }

      // 플레이스홀더 즉시 삽입
      setComponents((prev) => [
        {
          id,
          prompt,
          code: '',
          streamingCode: '',
          isStreaming: true,
          createdAt: new Date(),
        },
        ...prev,
      ]);

      // SSE ReadableStream 처리
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processBuffer = (isFinal = false) => {
        const lines = buffer.split('\n\n');

        if (!isFinal && lines.length > 1) {
          // 마지막 항목은 불완전할 수 있으므로 버퍼에 유지
          buffer = lines.pop() ?? '';
        } else if (isFinal) {
          buffer = '';
        }

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          try {
            const jsonStr = trimmed.slice(6).trim();
            if (!jsonStr) continue;

            const payload = JSON.parse(jsonStr);

            if (payload.type === 'chunk') {
              setComponents((prev) =>
                prev.map((c) =>
                  c.id === id
                    ? { ...c, streamingCode: c.streamingCode + payload.text }
                    : c
                )
              );
            } else if (payload.type === 'done') {
              setComponents((prev) =>
                prev.map((c) =>
                  c.id === id
                    ? {
                        ...c,
                        code: payload.code,
                        streamingCode: payload.code,
                        isStreaming: false,
                      }
                    : c
                )
              );
            } else if (payload.type === 'error') {
              throw new Error(payload.message);
            }
          } catch (err) {
            if (err instanceof SyntaxError) {
              console.warn('SSE JSON parse error:', trimmed, err.message);
            } else {
              throw err;
            }
          }
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        processBuffer(false);
      }

      // 최종 버퍼 플러시 (스트림 종료 후 남은 데이터 처리)
      buffer += decoder.decode();
      processBuffer(true);
    } catch (err) {
      // 오류 시 플레이스홀더 제거
      setComponents((prev) => prev.filter((c) => c.id !== id));
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const removeComponent = useCallback((id: string) => {
    setComponents((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setComponents([]);
  }, []);

  return { components, isLoading, error, generate, removeComponent, clearAll };
}
