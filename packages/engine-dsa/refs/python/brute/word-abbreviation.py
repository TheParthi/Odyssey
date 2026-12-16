from typing import Any, List, Optional

def _shorten(w, p):
    s = w[:p] + str(len(w) - p - 1) + w[-1]
    return s if len(s) < len(w) else w


def solve(words: List[str]) -> List[str]:
    n = len(words)
    pre = [1] * n
    abbr = [_shorten(w, 1) for w in words]
    for i in range(n):
        while True:
            same = [j for j in range(i + 1, n) if abbr[j] == abbr[i]]
            if not same:
                break
            same.append(i)
            for k in same:
                pre[k] += 1
                abbr[k] = _shorten(words[k], pre[k])
    return abbr
