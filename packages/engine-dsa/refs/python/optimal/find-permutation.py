from typing import List


def solve(s: str) -> List[int]:
    n = len(s) + 1
    perm = list(range(1, n + 1))
    i = 0
    while i < len(s):
        if s[i] == 'I':
            i += 1
            continue
        j = i
        while j < len(s) and s[j] == 'D':
            j += 1
        perm[i:j + 1] = perm[i:j + 1][::-1]
        i = j
    return perm
