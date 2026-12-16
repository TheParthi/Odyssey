from typing import Any, List, Optional

def solve(s: str) -> int:
    lens = []
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        lens.append(j - i)
        i = j
    best = 0
    for a in lens:
        same = sum(1 for b in lens if b == a)
        best = max(best, same)
    return best
