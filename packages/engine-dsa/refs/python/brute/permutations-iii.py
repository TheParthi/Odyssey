from typing import List


def solve(n: int) -> List[List[int]]:
    result = []
    perm = []
    used = [False] * (n + 1)

    def build() -> None:
        if len(perm) == n:
            if all(k == 0 or (perm[k] + perm[k - 1]) % 2 == 1 for k in range(n)):
                result.append(perm[:])
            return
        for v in range(1, n + 1):
            if not used[v]:
                used[v] = True
                perm.append(v)
                build()
                perm.pop()
                used[v] = False

    build()
    return result
