from typing import List


def solve(words: List[str], k: int) -> int:
    count = {}
    for w in words:
        if len(w) < k:
            continue
        pre = w[:k]
        count[pre] = count.get(pre, 0) + 1
    return sum(1 for c in count.values() if c >= 2)
