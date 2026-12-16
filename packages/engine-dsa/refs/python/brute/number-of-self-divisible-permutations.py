from math import gcd


def solve(n: int) -> int:
    used = [False] * (n + 1)
    count = [0]

    def place(i: int) -> None:
        if i > n:
            count[0] += 1
            return
        for v in range(1, n + 1):
            if not used[v] and gcd(v, i) == 1:
                used[v] = True
                place(i + 1)
                used[v] = False

    place(1)
    return count[0]
