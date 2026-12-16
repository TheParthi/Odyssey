from typing import List


def solve(prices: List[int], profits: List[int]) -> int:
    n = len(prices)
    m = max(prices)
    lt = [0] * (m + 1)
    rt = [0] * (m + 1)
    bl = [0] * n
    br = [0] * n
    for i in range(n):
        got = 0
        j = prices[i] - 1
        while j > 0:
            got = max(got, lt[j])
            j -= j & -j
        bl[i] = got
        j = prices[i]
        while j <= m:
            lt[j] = max(lt[j], profits[i])
            j += j & -j
    for i in range(n - 1, -1, -1):
        q = m + 1 - prices[i]
        got = 0
        j = q - 1
        while j > 0:
            got = max(got, rt[j])
            j -= j & -j
        br[i] = got
        j = q
        while j <= m:
            rt[j] = max(rt[j], profits[i])
            j += j & -j
    ans = -1
    for i in range(n):
        if bl[i] > 0 and br[i] > 0:
            ans = max(ans, bl[i] + profits[i] + br[i])
    return ans
