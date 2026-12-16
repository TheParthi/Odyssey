from typing import Any, List, Optional

def solve(k: int, w: int, profits: List[int], capital: List[int]) -> int:
    done = [False] * len(profits)
    money = w
    for _ in range(k):
        pick = -1
        for i in range(len(profits)):
            if not done[i] and capital[i] <= money and (pick == -1 or profits[i] > profits[pick]):
                pick = i
        if pick == -1:
            break
        done[pick] = True
        money += profits[pick]
    return money
