from typing import List

BITS = 6


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    srt = sorted(nums)
    order = sorted(range(len(queries)), key=lambda q: queries[q][1])
    root = [None, None]
    ans = [-1] * len(queries)
    k = 0
    for q in order:
        x, m = queries[q]
        while k < len(srt) and srt[k] <= m:
            cur = root
            for b in range(BITS - 1, -1, -1):
                bit = (srt[k] >> b) & 1
                if cur[bit] is None:
                    cur[bit] = [None, None]
                cur = cur[bit]
            k += 1
        if k == 0:
            continue
        node = root
        xor = 0
        for b in range(BITS - 1, -1, -1):
            want = 1 - ((x >> b) & 1)
            if node[want] is not None:
                xor |= 1 << b
                node = node[want]
            else:
                node = node[1 - want]
        ans[q] = xor
    return ans
