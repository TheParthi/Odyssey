from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    def push(h, x):
        h.append(x)
        i = len(h) - 1
        while i > 0 and h[i][0] < h[(i - 1) >> 1][0]:
            p = (i - 1) >> 1
            h[i], h[p] = h[p], h[i]
            i = p

    def pop(h):
        last = h.pop()
        if not h:
            return
        h[0] = last
        i = 0
        while True:
            m = i
            for c in (2 * i + 1, 2 * i + 2):
                if c < len(h) and h[c][0] < h[m][0]:
                    m = c
            if m == i:
                break
            h[i], h[m] = h[m], h[i]
            i = m

    count = {}
    for x in nums:
        count[x] = count.get(x, 0) + 1
    heap = []
    for x, c in count.items():
        push(heap, (c, x))
        if len(heap) > k:
            pop(heap)
    res = [e[1] for e in heap]
    res.sort(key=lambda x: (-count[x], x))
    return res
