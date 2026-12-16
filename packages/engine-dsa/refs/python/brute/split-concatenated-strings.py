from typing import List


def solve(strs: List[str]) -> str:
    best = ''
    for mask in range(1 << len(strs)):
        loop = ''.join(s[::-1] if (mask >> k) & 1 else s for k, s in enumerate(strs))
        for cut in range(len(loop)):
            cand = loop[cut:] + loop[:cut]
            if cand > best:
                best = cand
    return best
