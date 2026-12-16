from typing import List


def solve(nums: List[int], k: int) -> bool:
    total = sum(nums)
    if total % k != 0:
        return False
    target = total // k
    a = sorted(nums, reverse=True)
    if a[0] > target:
        return False
    buckets = [0] * k

    def place(idx: int) -> bool:
        if idx == len(a):
            return True
        for b in range(k):
            if b > 0 and buckets[b] == buckets[b - 1]:
                continue
            if buckets[b] + a[idx] <= target:
                buckets[b] += a[idx]
                done = place(idx + 1)
                buckets[b] -= a[idx]
                if done:
                    return True
        return False

    return place(0)
