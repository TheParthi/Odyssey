from typing import List


def solve(word: str) -> List[str]:
    n = len(word)
    res = []
    for mask in range(1 << n):
        s = ''
        run = 0
        for j in range(n):
            if (mask >> j) & 1:
                run += 1
            else:
                s += (str(run) if run > 0 else '') + word[j]
                run = 0
        if run > 0:
            s += str(run)
        res.append(s)
    res.sort()
    return res
