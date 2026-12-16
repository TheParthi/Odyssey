from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    if n == 0:
        return 0
    length = [1] * n
    cnt = [1] * n
    for i in range(n):
        for j in range(i):
            if nums[j] < nums[i]:
                if length[j] + 1 > length[i]:
                    length[i] = length[j] + 1
                    cnt[i] = cnt[j]
                elif length[j] + 1 == length[i]:
                    cnt[i] += cnt[j]
    best = max(length)
    return sum(c for l, c in zip(length, cnt) if l == best)
