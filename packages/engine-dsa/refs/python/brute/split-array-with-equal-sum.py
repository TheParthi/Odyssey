from typing import List


def solve(nums: List[int]) -> bool:
    n = len(nums)
    pre = [0]
    for x in nums:
        pre.append(pre[-1] + x)
    for i in range(1, n):
        for j in range(i + 2, n):
            for k in range(j + 2, n - 1):
                a = pre[i]
                b = pre[j] - pre[i + 1]
                c = pre[k] - pre[j + 1]
                d = pre[n] - pre[k + 1]
                if a == b and b == c and c == d:
                    return True
    return False
