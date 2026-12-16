from typing import List


def solve(nums: List[int]) -> bool:
    n = len(nums)
    pre = [0]
    for x in nums:
        pre.append(pre[-1] + x)
    for j in range(3, n - 3):
        seen = set()
        for i in range(1, j - 1):
            if pre[i] == pre[j] - pre[i + 1]:
                seen.add(pre[i])
        for k in range(j + 2, n - 1):
            c = pre[k] - pre[j + 1]
            if c == pre[n] - pre[k + 1] and c in seen:
                return True
    return False
