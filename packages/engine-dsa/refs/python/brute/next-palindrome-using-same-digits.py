from typing import List


def solve(num: str) -> str:
    n = len(num)
    half = list(num[: n // 2])
    mid = num[n // 2] if n % 2 == 1 else ""
    best = ""
    used = [False] * len(half)
    pick: List[str] = []

    def build() -> None:
        nonlocal best
        if len(pick) == len(half):
            left = "".join(pick)
            cand = left + mid + left[::-1]
            if cand > num and (best == "" or cand < best):
                best = cand
            return
        for k in range(len(half)):
            if used[k]:
                continue
            used[k] = True
            pick.append(half[k])
            build()
            pick.pop()
            used[k] = False

    build()
    return best
