from typing import List


def solve(nums: List[int], k: int) -> int:
    exps = [(0, 0, 0), (0, 0, 0), (1, 0, 0), (0, 1, 0), (2, 0, 0), (0, 0, 1), (1, 1, 0)]
    primes = [2, 3, 5]
    target = [0, 0, 0]
    rest = k
    for p in range(3):
        while rest % primes[p] == 0:
            rest //= primes[p]
            target[p] += 1
    if rest != 1:
        return 0
    ways = {(0, 0, 0): 1}
    for x in nums:
        a, b, c = exps[x]
        nxt = {}
        for (u, v, w), cnt in ways.items():
            for s in (1, -1, 0):
                to = (u + s * a, v + s * b, w + s * c)
                nxt[to] = nxt.get(to, 0) + cnt
        ways = nxt
    return ways.get(tuple(target), 0)
