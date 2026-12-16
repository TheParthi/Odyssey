from typing import List


def solve(arrival: List[int], state: List[int]) -> List[int]:
    n = len(arrival)
    ans = [-1] * n
    left = n
    t = 0
    last = 1
    while left > 0:
        pick = -1
        for i in range(n):
            if ans[i] == -1 and arrival[i] <= t:
                if pick == -1 or (state[pick] != last and state[i] == last):
                    pick = i
        if pick == -1:
            last = 1
        else:
            ans[pick] = t
            last = state[pick]
            left -= 1
        t += 1
    return ans
