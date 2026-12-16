from typing import Any, List, Optional

def solve(s: str, p: str) -> List[int]:
    res = []
    m = len(p)
    cnt = [0] * 26
    for c in p:
        cnt[ord(c) - 97] += 1
    for i, c in enumerate(s):
        cnt[ord(c) - 97] -= 1
        if i >= m:
            cnt[ord(s[i - m]) - 97] += 1
        if i >= m - 1 and all(x == 0 for x in cnt):
            res.append(i - m + 1)
    return res
