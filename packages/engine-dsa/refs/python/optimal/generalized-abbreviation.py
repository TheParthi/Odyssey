from typing import List


def solve(word: str) -> List[str]:
    res = []

    def go(i, cur, count):
        if i == len(word):
            res.append(cur + str(count) if count > 0 else cur)
            return
        go(i + 1, cur, count + 1)
        go(i + 1, cur + (str(count) if count > 0 else '') + word[i], 0)

    go(0, '', 0)
    res.sort()
    return res
