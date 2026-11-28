// 세트 생성 (설계 §6.2). DOM에 의존하지 않아 node --test로 확인한다.

/** seed가 같으면 같은 수열을 내는 난수 생성기 (mulberry32) */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 진행 상황에 기록이 없으면 단어의 initial 값을 상태로 쓴다 */
export function statusOf(word, progress) {
  return progress?.[word.id]?.status ?? word.initial ?? 'known';
}

/**
 * @param words    단어 배열
 * @param progress 진행 상황 { [id]: { status, wrong, ... } }
 * @param opts     { setCount, setSize, unknownRatio, allowRepeat }
 * @param seed     섞기 seed
 * @returns { sets: string[][], reason?: 'no-unknown', dropped: number }
 */
export function buildSets(words, progress, opts, seed) {
  const N = Math.max(1, Math.floor(opts.setCount) || 1);
  const S = Math.max(1, Math.floor(opts.setSize) || 1);
  const rand = mulberry32(seed);

  const unknown = shuffle(words.filter((w) => statusOf(w, progress) === 'unknown'), rand);
  const known = shuffle(words.filter((w) => statusOf(w, progress) !== 'unknown'), rand);
  if (unknown.length === 0) return { sets: [], reason: 'no-unknown', dropped: 0 };

  const uSlots = Math.min(S, Math.max(0, Math.round(S * opts.unknownRatio)));
  const sets = Array.from({ length: N }, () => []);
  let dropped = 0;

  // 1. 모름 단어를 세트마다 돌아가며 한 번씩 넣는다.
  //    모름 칸이 다 차면 앎 칸을 쓰고, 그래도 자리가 없으면 넣지 못한 수를 센다.
  unknown.forEach((w, i) => {
    let target = null;
    for (let k = 0; k < N && !target; k++) {
      const s = sets[(i + k) % N];
      if (s.length < uSlots) target = s;
    }
    for (let k = 0; k < N && !target; k++) {
      const s = sets[(i + k) % N];
      if (s.length < S) target = s;
    }
    if (target) target.push(w.id);
    else dropped++;
  });

  // 2. 모름 칸이 남으면 틀린 횟수가 많은 단어부터 다른 세트에 한 번 더 넣는다.
  if (opts.allowRepeat) {
    const wrong = (w) => progress?.[w.id]?.wrong || 0;
    const cand = unknown.slice().sort((a, b) => wrong(b) - wrong(a)); // 같은 값이면 섞인 순서 유지
    for (const w of cand) {
      let best = null;
      for (const s of sets) {
        if (s.length < uSlots && !s.includes(w.id) && (!best || s.length < best.length)) best = s;
      }
      if (best) best.push(w.id);
    }
  }

  // 3. 남는 칸은 앎 단어로 채운다. 앎 단어를 돌려 가며 써서 세트 사이에 고르게 퍼뜨린다.
  if (known.length) {
    let k = 0;
    for (const s of sets) {
      let tried = 0;
      while (s.length < S && tried < known.length) {
        const w = known[k % known.length];
        k++;
        tried++;
        if (!s.includes(w.id)) {
          s.push(w.id);
          tried = 0;
        }
      }
    }
  }

  // 4. 세트 안의 순서를 섞는다.
  return { sets: sets.map((s) => shuffle(s, rand)), dropped };
}
