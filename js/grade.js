// 입력 모드 채점 (설계 §6.4)

/** 앞뒤 공백 제거 → 소문자 → 연속 공백 하나로 → 끝 문장부호 제거 */
export function normalize(s) {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:"'…]+$/u, '')
    .trim();
}

export function isCorrect(input, answers) {
  const n = normalize(input);
  if (!n) return false;
  return (answers || []).some((a) => normalize(a) === n);
}

/** 구절에서 surface 위치를 찾아 앞/뒤로 나눈다 (대소문자 무시, 첫 번째 위치) */
export function splitPhrase(phrase, surface) {
  const p = String(phrase ?? '');
  const i = surface ? p.toLowerCase().indexOf(String(surface).toLowerCase()) : -1;
  if (i < 0) return { before: p, match: '', after: '', found: false };
  return { before: p.slice(0, i), match: p.slice(i, i + surface.length), after: p.slice(i + surface.length), found: true };
}
