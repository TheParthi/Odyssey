from typing import List


def solve(heroes: List[int], monsters: List[int], coins: List[int]) -> List[int]:
    ans: List[int] = []
    for hero in heroes:
        total = 0
        for j, power in enumerate(monsters):
            if power <= hero:
                total += coins[j]
        ans.append(total)
    return ans
