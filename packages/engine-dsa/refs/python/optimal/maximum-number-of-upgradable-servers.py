from typing import List


def solve(count: List[int], upgrade: List[int], sell: List[int], money: List[int]) -> List[int]:
    ans = []
    for c, u, s, m in zip(count, upgrade, sell, money):
        budget = m + c * s
        ans.append(min(c, budget // (u + s)))
    return ans
