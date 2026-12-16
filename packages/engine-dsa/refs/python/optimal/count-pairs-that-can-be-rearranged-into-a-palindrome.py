from typing import List


def solve(words: List[str]) -> int:
    seen = {}
    count = 0
    for w in words:
        mask = 0
        for ch in w:
            mask ^= 1 << (ord(ch) - 97)
        count += seen.get(mask, 0)
        for b in range(26):
            count += seen.get(mask ^ (1 << b), 0)
        seen[mask] = seen.get(mask, 0) + 1
    return count
