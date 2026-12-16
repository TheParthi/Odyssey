from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    count = {}
    for x in nums:
        count[x] = count.get(x, 0) + 1
    buckets = [[] for _ in range(len(nums) + 1)]
    for x, c in count.items():
        buckets[c].append(x)
    res = []
    c = len(nums)
    while c > 0 and len(res) < k:
        res.extend(buckets[c])
        c -= 1
    res.sort(key=lambda x: (-count[x], x))
    return res
