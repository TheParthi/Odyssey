from typing import List


def solve(nums: List[int]) -> int:
    m1 = m2 = m3 = float('-inf')
    n1 = n2 = float('inf')
    for x in nums:
        if x > m1:
            m1, m2, m3 = x, m1, m2
        elif x > m2:
            m2, m3 = x, m2
        elif x > m3:
            m3 = x
        if x < n1:
            n1, n2 = x, n1
        elif x < n2:
            n2 = x
    return max(m1 * m2 * m3, n1 * n2 * m1)
