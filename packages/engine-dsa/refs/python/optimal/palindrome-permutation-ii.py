from collections import Counter
from typing import List


def solve(s: str) -> List[str]:
    count = Counter(s)
    mid = ''
    half = []
    for ch in sorted(count):
        c = count[ch]
        if c % 2 == 1:
            if mid:
                return []
            mid = ch
        half.extend(ch * (c // 2))
    used = [False] * len(half)
    out = []
    path = []

    def build():
        if len(path) == len(half):
            p = ''.join(path)
            out.append(p + mid + p[::-1])
            return
        for i in range(len(half)):
            if used[i] or (i > 0 and half[i] == half[i - 1] and not used[i - 1]):
                continue
            used[i] = True
            path.append(half[i])
            build()
            path.pop()
            used[i] = False

    build()
    return out
