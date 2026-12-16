from typing import List


def solve(count: List[int], upgrade: List[int], sell: List[int], money: List[int]) -> List[int]:
    ans: List[int] = []
    for i in range(len(count)):
        x = count[i]
        while x > 0 and x * upgrade[i] > money[i] + (count[i] - x) * sell[i]:
            x -= 1
        ans.append(x)
    return ans
