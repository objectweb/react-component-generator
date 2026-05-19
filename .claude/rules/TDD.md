# TDD 규칙

⚠️ **이 규칙은 Rigid — 상황에 맞게 변형하지 마라**

---

## 1. 적용 기준 구분

### 🟢 TDD 필수 적용 대상
- **비즈니스 로직**: 컴포넌트 생성 로직, 상태 관리 훅, AI 프롬프트 처리
- **API 엔드포인트**: `/api/generate` 요청/응답 처리, 에러 핸들링
- **유틸 함수**: 데이터 변환, 검증, 포맷팅, 문자열 처리
- **버그 수정**: 모든 버그 수정은 먼저 실패 테스트 작성 후 수정

### 🔴 TDD 불필요 대상
- **TypeScript 타입 정의**: 타입은 컴파일러가 검증
- **설정 파일**: `tsconfig.json`, `eslint.config.js`, `vite.config.ts` 등
- **순수 UI/스타일 렌더링**: JSX 마크업, 레이아웃, CSS (브라우저 테스트로 검증)
- **react-live 컴포넌트 생성 결과**: 생성된 코드 자체는 타입 검증/린트로 충분

### 🟡 프로젝트별 우선 규칙
**CLAUDE.md/AGENTS.md에 명시된 규칙이 있으면 그것을 우선 적용한다.**
- `src/AGENTS.md` 참조 → 프론트엔드 테스트 규칙
- `server/AGENTS.md` 참조 → 백엔드 테스트 규칙

---

## 2. RED-GREEN-REFACTOR 사이클

### RED: 실패하는 테스트 작성
**원칙**: 하나의 동작 = 하나의 테스트

1. **한 번에 하나의 동작만 테스트한다**
   - ❌ "컴포넌트 생성 + 검증 + 저장" (하나의 테스트에 여러 동작)
   - ✅ "유효한 프롬프트로 호출하면 컴포넌트 코드를 반환한다"

2. **반드시 테스트를 실행해서 RED 확인**
   ```bash
   bun test -- --watch
   ```
   - 테스트가 실패하는 모습을 눈으로 직접 본다
   - 실패 이유가 **"기능이 아직 구현되지 않았다"**이어야 한다
   - 테스트 자체의 문법 오류는 안 된다

3. **테스트 이름은 동작 기반으로 작성**
   ```typescript
   // ❌ test('generate')
   // ✅ test('generates plain JavaScript code when given a valid prompt')
   ```

### GREEN: 최소한의 코드만 작성
**원칙**: 테스트를 통과시키는 것만 구현 (YAGNI — You Aren't Gonna Need It)

1. **테스트를 통과시키는 최소 코드만 작성**
   - 미래를 위한 "확장성 있는" 코드는 금지
   - 에러 처리는 테스트가 요구할 때만 추가
   - 불필요한 인자/옵션은 추가하지 말 것

2. **신규 테스트와 기존 테스트 모두 통과 확인**
   ```bash
   bun test
   ```
   - 기존 테스트가 깨졌다면 즉시 수정
   - 기존 기능을 절대 건드리지 말 것

3. **하드코딩 OK (이 단계에서는)**
   ```typescript
   // 이 단계에서 OK: return 'exact-component-code'
   // REFACTOR 단계에서 추상화
   ```

### REFACTOR: 중복 제거 & 개선
**원칙**: GREEN 상태 유지, 새 동작 추가 금지

1. **리팩터링 목표**
   - 중복 코드 제거
   - 함수명/변수명 개선
   - 헬퍼 함수 추출
   - 매직 넘버 상수화

2. **테스트는 한 번도 실패하지 않아야 함**
   ```bash
   bun test  # 계속 녹색이어야 함
   ```

3. **금지사항**
   - 새로운 기능 추가 (다음 RED로 돌아가라)
   - 구조 대대적 변경 (작은 단위로)
   - 성능 최적화 (테스트가 요구하면 그때 추가)

4. **예시**
   ```typescript
   // GREEN: 하드코딩된 상태
   function validatePrompt(prompt) {
     return prompt && prompt.length > 0;
   }

   // REFACTOR: 검증 규칙 상수화
   const MIN_PROMPT_LENGTH = 1;
   function validatePrompt(prompt) {
     return prompt && prompt.length >= MIN_PROMPT_LENGTH;
   }
   ```

### 반복
**다음 동작에 대해 RED부터 시작한다**
```
RED → GREEN → REFACTOR → RED → GREEN → REFACTOR → ...
```

---

## 3. 삭제 강제 규칙

### ⚠️ 테스트 전에 프로덕션 코드를 작성했다면?
**반드시 삭제하고 RED부터 재시작한다**

```typescript
// ❌ 이미 구현된 함수가 있음
function generateComponent(prompt) {
  return callAI(prompt);  // 이미 구현됨
}

// 이제 테스트를 작성했는데 이미 구현되어 있음
```

**해결책**: 구현된 코드를 삭제하고 테스트부터 다시 작성
```bash
git diff  # 구현 코드 확인
git checkout -- src/hooks/useComponentGenerator.ts  # 삭제
# 이제 RED부터 시작
```

### "참고용"으로 남기는 것은 금지
- 주석으로 "나중에 구현하기 위해" 남기는 코드도 안 됨
- 진짜 필요하면 LINEAR/GitHub Issues에 기록할 것

---

## 4. 변명 차단표

| 변명 | 반론 |
|------|------|
| **"너무 단순한 함수라 테스트 불필요"** | 가장 간단한 코드일수록 가장 많이 깨진다. 간단하면 5줄짜리 테스트도 쉽다. |
| **"나중에 테스트 추가하겠다"** | 나중은 절대 온다. "나중"은 TDD의 가장 큰 적. 지금 당장 작성. |
| **"시간이 없다"** | TDD로 작성하는 게 디버깅 시간을 줄인다. 급할수록 TDD. |
| **"이 코드는 너무 복잡해서 테스트 불가능"** | 테스트 불가능하면 설계가 잘못됐다. 코드를 나누거나 의존성을 제거할 것. |
| **"이미 수동으로 확인했으니 테스트는 안 해도 된다"** | 수동 확인은 재현 불가능. 다음 달에 누군가 그 코드를 건드리면? 자동화하지 않은 테스트는 테스트가 아니다. |
| **"삭제하면 지금까지 작성한 구현 코드가 낭비된다"** | 테스트 없이 작성한 코드는 이미 낭비다. 지금 비용을 낼 것인가, 나중에 더 큰 비용을 낼 것인가. |
| **"이건 프로토타입이니까 TDD는 나중에"** | 프로토타입도 TDD로 작성한다. 프로토타입이 본 코드가 된다. |
| **"AI가 생성한 코드라 수정할 수 없다"** | `useComponentGenerator` 훅과 `/api/generate` 엔드포인트는 **당신의** 코드다. 생성된 리액트 컴포넌트 자체는 테스트 범위 밖. |

---

## 5. 프로젝트별 규칙 우선 조항

### 프론트엔드 (src/)
**`src/AGENTS.md`** 참조 → 없으면 이 파일의 규칙 적용
- `useComponentGenerator` 훅의 상태 관리: **TDD 필수**
- 컴포넌트 생성 요청/응답 처리: **TDD 필수**
- react-live 렌더링: **UI 테스트는 수동 또는 E2E** (단위 테스트 불필요)

### 백엔드 (server/)
**`server/AGENTS.md`** 참조 → 없으면 이 파일의 규칙 적용
- API 라우트 (`/api/generate`): **TDD 필수**
- 프로바이더 통합 (Anthropic/Google): **TDD 필수**
- 에러 핸들링: **TDD 필수** (API 키 노출 차단 등)

### 우선순위
```
1. 프로젝트 AGENTS.md (src/, server/)
2. 프로젝트 CLAUDE.md
3. 이 TDD.md (기본값)
```

---

## 6. 체크리스트

**코드를 커밋하기 전에 확인**:

- [ ] **RED**: 새 기능마다 먼저 실패하는 테스트 작성 후 실행
- [ ] **GREEN**: `bun test`로 신규 + 기존 테스트 모두 통과 확인
- [ ] **REFACTOR**: 불필요한 구현 코드 제거, 중복 정리
- [ ] **린트**: `bun lint` 통과
- [ ] **타입 체크**: `bun build` 통과 (TypeScript 에러 없음)
- [ ] **커밋 메시지**: Conventional Commits 형식 (`feat:`, `fix:`, `test:`)

---

## 참고

- Bun 테스트 실행: `bun test`
- 참고 자료: [Test-Driven Development by Example](https://www.amazon.com/Test-Driven-Development-Kent-Beck/dp/0321146530) (Kent Beck)
