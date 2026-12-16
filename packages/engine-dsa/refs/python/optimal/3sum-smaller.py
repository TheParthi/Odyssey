from typing import List


def solve(nums: List[int], target: int) -> int:
    a = sorted(nums)
    count = 0
    for i in range(len(a) - 2):
        j, k = i + 1, len(a) - 1
        while j < k:
            if a[i] + a[j] + a[k] < target:
                count += k - j
                j += 1
            else:
                k -= 1
    return count
