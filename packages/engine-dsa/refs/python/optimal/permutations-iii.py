from typing import List


def solve(n: int) -> List[List[int]]:
    result = []
    perm = []
    used = [False] * (n + 1)

    def build():
        if len(perm) == n:
            result.append(perm[:])
            return
        for v in range(1, n + 1):
            if not used[v] and (not perm or (v + perm[-1]) % 2 == 1):
                used[v] = True
                perm.append(v)
                build()
                perm.pop()
                used[v] = False

    build()
    return result
