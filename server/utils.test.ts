import { describe, it, expect } from 'bun:test';
import { stripCodeFences, ensureRenderCall, resolveApiKey } from './utils';

describe('stripCodeFences', () => {
  it('마크다운 코드 펜스를 제거한다', () => {
    const code = '```jsx\nconst Button = () => <button>Click</button>;\nrender(<Button />);\n```';
    const result = stripCodeFences(code);
    expect(result).not.toContain('```');
    expect(result).toContain('const Button');
  });

  it('jsx 언어 지정자를 제거한다', () => {
    const code = '```jsx\nconst App = () => <div>Hello</div>\n```';
    const result = stripCodeFences(code);
    expect(result).toBe('const App = () => <div>Hello</div>');
  });

  it('javascript 언어 지정자를 제거한다', () => {
    const code = '```javascript\nconst x = 1;\n```';
    const result = stripCodeFences(code);
    expect(result).toBe('const x = 1;');
  });

  it('코드 펜스가 없으면 그대로 반환한다', () => {
    const code = 'const Button = () => <button>Click</button>;';
    const result = stripCodeFences(code);
    expect(result).toBe(code);
  });

  it('앞뒤 공백을 제거한다', () => {
    const code = '  \n  const x = 1;  \n  ';
    const result = stripCodeFences(code);
    expect(result).toBe('const x = 1;');
  });
});

describe('ensureRenderCall', () => {
  it('render 호출이 없으면 추가한다', () => {
    const code = 'const Button = () => <button>Click</button>;';
    const result = ensureRenderCall(code);
    expect(result).toContain('render(<Button />)');
  });

  it('render 호출이 있으면 그대로 반환한다', () => {
    const code = 'const Button = () => <button>Click</button>;\nrender(<Button />);';
    const result = ensureRenderCall(code);
    expect(result).toBe(code);
  });

  it('함수 정의 컴포넌트에서 이름을 추출한다', () => {
    const code = 'function MyComponent() { return <div>Hello</div>; }';
    const result = ensureRenderCall(code);
    expect(result).toContain('render(<MyComponent />)');
  });

  it('컴포넌트 이름이 없으면 코드만 반환한다', () => {
    const code = 'const x = <div>Hello</div>;';
    const result = ensureRenderCall(code);
    expect(result).toBe(code);
  });

  it('여러 줄의 코드에서 작동한다', () => {
    const code = `const Counter = () => {
  const [count, setCount] = React.useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
};`;
    const result = ensureRenderCall(code);
    expect(result).toContain('render(<Counter />)');
    expect(result).toContain('const Counter');
  });
});

describe('resolveApiKey', () => {
  it('클라이언트 키가 우선된다', () => {
    const envKeys = { anthropic: 'env-key', google: 'google-env' };
    const result = resolveApiKey('anthropic', 'client-key', envKeys);
    expect(result).toBe('client-key');
  });

  it('클라이언트 키가 없으면 환경 변수를 사용한다', () => {
    const envKeys = { anthropic: 'env-key', google: 'google-env' };
    const result = resolveApiKey('anthropic', undefined, envKeys);
    expect(result).toBe('env-key');
  });

  it('둘 다 없으면 null을 반환한다', () => {
    const envKeys = { anthropic: undefined, google: undefined };
    const result = resolveApiKey('anthropic', undefined, envKeys);
    expect(result).toBeNull();
  });

  it('google 프로바이더를 지원한다', () => {
    const envKeys = { anthropic: undefined, google: 'google-key' };
    const result = resolveApiKey('google', undefined, envKeys);
    expect(result).toBe('google-key');
  });
});
