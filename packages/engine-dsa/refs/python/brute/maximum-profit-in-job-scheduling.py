from typing import List


def solve(startTime: List[int], endTime: List[int], profit: List[int]) -> int:
    order = sorted(range(len(startTime)), key=lambda i: startTime[i])

    def best(pos: int) -> int:
        if pos == len(order):
            return 0
        job = order[pos]
        skip = best(pos + 1)
        nxt = pos + 1
        while nxt < len(order) and startTime[order[nxt]] < endTime[job]:
            nxt += 1
        take = profit[job] + best(nxt)
        return max(skip, take)

    return best(0)
