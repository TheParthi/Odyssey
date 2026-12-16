from typing import List


def solve(strs: List[str]) -> str:
    big = [max(s, s[::-1]) for s in strs]
    best = ''
    for i in range(len(strs)):
        rest = ''.join(big[i + 1:]) + ''.join(big[:i])
        for piece in (big[i], big[i][::-1]):
            for j in range(len(piece)):
                cand = piece[j:] + rest + piece[:j]
                if cand > best:
                    best = cand
    return best
