from typing import List


def solve(arr: List[str]) -> int:
    masks, lens = [], []
    for w in arr:
        m, ok = 0, True
        for ch in w:
            bit = 1 << (ord(ch) - 97)
            if m & bit:
                ok = False
            m |= bit
        if ok:
            masks.append(m)
            lens.append(len(w))

    def dfs(i: int, used: int, ln: int) -> int:
        if i == len(masks):
            return ln
        best = dfs(i + 1, used, ln)
        if used & masks[i] == 0:
            best = max(best, dfs(i + 1, used | masks[i], ln + lens[i]))
        return best

    return dfs(0, 0, 0)
