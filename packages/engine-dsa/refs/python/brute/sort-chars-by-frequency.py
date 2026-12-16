from typing import List


def solve(s: str) -> List[str]:
    pairs = []
    for ch in dict.fromkeys(s):
        pairs.append((ch, s.count(ch)))
    pairs.sort(key=lambda p: (-p[1], p[0]))
    return [p[0] for p in pairs]
