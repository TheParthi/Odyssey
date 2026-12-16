from collections import deque
from typing import List


def solve(nums: List[int], a: int, b: int) -> int:
    n = len(nums)
    pre = [0] * (n + 1)
    for i in range(n):
        pre[i + 1] = pre[i] + nums[i]
    dq = deque()
    best = None
    for j in range(a, n + 1):
        s = j - a
        while dq and pre[dq[-1]] >= pre[s]:
            dq.pop()
        dq.append(s)
        while dq[0] < j - b:
            dq.popleft()
        v = pre[j] - pre[dq[0]]
        if best is None or v > best:
            best = v
    return best
