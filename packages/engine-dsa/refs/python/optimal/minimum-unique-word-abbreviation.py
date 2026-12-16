from typing import List


def _abbreviate(word, mask):
    out = []
    run = 0
    for i, ch in enumerate(word):
        if (mask >> i) & 1:
            if run > 0:
                out.append(str(run))
            out.append(ch)
            run = 0
        else:
            run += 1
    if run > 0:
        out.append(str(run))
    return ''.join(out)


def solve(target: str, dictionary: List[str]) -> str:
    m = len(target)
    diffs = []
    for w in dictionary:
        if len(w) == m:
            d = 0
            for i in range(m):
                if w[i] != target[i]:
                    d |= 1 << i
            diffs.append(d)
    if not diffs:
        return str(m)
    best = ''
    best_len = m + 1
    for mask in range(1 << m):
        if any((mask & d) == 0 for d in diffs):
            continue
        length = 0
        for i in range(m):
            if (mask >> i) & 1 or i == 0 or (mask >> (i - 1)) & 1:
                length += 1
        if length < best_len:
            best = _abbreviate(target, mask)
            best_len = length
        elif length == best_len:
            s = _abbreviate(target, mask)
            if s < best:
                best = s
    return best
