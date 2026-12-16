from typing import List


def solve(timeReq: List[int], splitTime: int) -> int:
    def best(lst):
        if len(lst) == 1:
            return lst[0]
        answer = float('inf')
        for i in range(len(lst)):
            for j in range(i + 1, len(lst)):
                rest = [x for k, x in enumerate(lst) if k != i and k != j]
                rest.append(max(lst[i], lst[j]) + splitTime)
                answer = min(answer, best(rest))
        return answer

    return best(timeReq)
