from typing import List


def solve(pat: str, txt: str) -> List[int]:
    m, n = len(pat), len(txt)
    res: List[int] = []
    i = 0
    while i + m <= n:
        j = 0
        while j < m and txt[i + j] == pat[j]:
            j += 1
        if j == m:
            res.append(i)
        i += 1
    return res
