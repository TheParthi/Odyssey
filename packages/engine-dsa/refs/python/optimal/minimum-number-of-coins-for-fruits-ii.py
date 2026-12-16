from typing import List


def solve(prices: List[int]) -> int:
    n = len(prices)
    f = [0] * n
    dq = []
    head = 0
    for i in range(n - 1, -1, -1):
        while head < len(dq) and dq[head] > 2 * i + 2:
            head += 1
        f[i] = prices[i] if 2 * i + 2 >= n else prices[i] + f[dq[head]]
        while len(dq) > head and f[dq[-1]] >= f[i]:
            dq.pop()
        dq.append(i)
    return f[0]
