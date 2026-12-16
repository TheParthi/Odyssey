from typing import Any, List, Optional


def solve(s: str) -> int:
    found = set()
    n = len(s)
    for i in range(n):
        for j in range(i + 1, n + 1):
            sub = s[i:j]
            cnt = [0] * 10
            for ch in sub:
                cnt[int(ch)] += 1
            used = [c for c in cnt if c > 0]
            if all(c == used[0] for c in used):
                found.add(sub)
    return len(found)
