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

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;

          try {
            const payload = JSON.parse(line.slice(6));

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
              // JSON 파싱 에러, 무시하고 계속
            } else {
              throw err;
            }
          }
        }
      }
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
