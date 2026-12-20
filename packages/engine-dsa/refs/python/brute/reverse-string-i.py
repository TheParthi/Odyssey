from typing import List


def solve(s: List[str]) -> List[str]:
    def go(i: int, j: int) -> None:
        if i >= j:
            return
        s[i], s[j] = s[j], s[i]
        go(i + 1, j - 1)

    go(0, len(s) - 1)
    return s
