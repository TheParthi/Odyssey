from collections import Counter


def solve(s: str, k: int) -> str:
    cnt = Counter(s)
    return ''.join(c for c in s if cnt[c] < k)
