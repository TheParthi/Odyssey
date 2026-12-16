from typing import List


def solve(pat: str, txt: str) -> List[int]:
    B, M = 26, 101
    m, n = len(pat), len(txt)
    res = []
    if m > n:
        return res

    def val(c: str) -> int:
        return ord(c) - 96

    high = 1
    for _ in range(1, m):
        high = (high * B) % M
    hp = hw = 0
    for k in range(m):
        hp = (hp * B + val(pat[k])) % M
        hw = (hw * B + val(txt[k])) % M
    for i in range(n - m + 1):
        if hw == hp and txt[i:i + m] == pat:
            res.append(i)
        if i + m < n:
            hw = (hw - val(txt[i]) * high % M + M) % M
            hw = (hw * B + val(txt[i + m])) % M
    return res
