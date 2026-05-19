import { describe, test, expect } from 'bun:test';
import { sseChunk, parseAnthropicSSELine, parseGoogleStreamChunk } from './index';

describe('SSE helpers', () => {
  describe('sseChunk', () => {
    test('encodes JSON payload as SSE data line with newlines', () => {
      const result = sseChunk({ type: 'chunk', text: 'hello' });
      const expected = new TextEncoder().encode('data: {"type":"chunk","text":"hello"}\n\n');
      expect(result).toEqual(expected);
    });

    test('handles nested JSON payload', () => {
      const payload = { type: 'done', code: 'const App = () => {};\n\nrender(<App />);' };
      const result = sseChunk(payload);
      const expected = new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
      expect(result).toEqual(expected);
    });
  });

  describe('parseAnthropicSSELine', () => {
    test('extracts text from content_block_delta event', () => {
      const line = 'data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"const"}}';
      expect(parseAnthropicSSELine(line)).toEqual({ type: 'text', text: 'const' });
    });

    test('ignores content_block_delta with non-text delta type', () => {
      const line = 'data: {"type":"content_block_delta","index":0,"delta":{"type":"input_json_delta"}}';
      expect(parseAnthropicSSELine(line)).toBeNull();
    });

    test('returns stop type for message_stop event', () => {
      const line = 'data: {"type":"message_stop"}';
      expect(parseAnthropicSSELine(line)).toEqual({ type: 'stop' });
    });

    test('returns null for unrelated event types', () => {
      const line = 'data: {"type":"ping"}';
      expect(parseAnthropicSSELine(line)).toBeNull();
    });

    test('handles malformed JSON gracefully', () => {
      const line = 'data: {malformed json}';
      expect(parseAnthropicSSELine(line)).toBeNull();
    });

    test('returns null if line does not start with data:', () => {
      const line = 'event: content_block_delta\ndata: {}';
      expect(parseAnthropicSSELine(line)).toBeNull();
    });
  });

  describe('parseGoogleStreamChunk', () => {
    test('extracts text from valid Google streaming chunk', () => {
      const chunk = {
        candidates: [
          {
            content: {
              parts: [{ text: 'hello world' }],
            },
            finishReason: 'STOP',
          },
        ],
      };
      expect(parseGoogleStreamChunk(chunk)).toEqual({ type: 'text', text: 'hello world' });
    });

    test('detects MAX_TOKENS finish reason', () => {
      const chunk = {
        candidates: [
          {
            content: { parts: [] },
            finishReason: 'MAX_TOKENS',
          },
        ],
      };
      expect(parseGoogleStreamChunk(chunk)).toEqual({ type: 'maxTokens' });
    });

    test('returns null for empty parts', () => {
      const chunk = {
        candidates: [
          {
            content: { parts: [] },
            finishReason: 'STOP',
          },
        ],
      };
      expect(parseGoogleStreamChunk(chunk)).toBeNull();
    });

    test('returns null when candidates is empty', () => {
      const chunk = { candidates: [] };
      expect(parseGoogleStreamChunk(chunk)).toBeNull();
    });

    test('handles missing content gracefully', () => {
      const chunk = { candidates: [{}] };
      expect(parseGoogleStreamChunk(chunk)).toBeNull();
    });

    test('handles null input', () => {
      expect(parseGoogleStreamChunk(null)).toBeNull();
    });

    test('handles string input', () => {
      expect(parseGoogleStreamChunk('string')).toBeNull();
    });
  });
});
