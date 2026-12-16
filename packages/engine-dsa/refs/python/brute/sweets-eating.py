from typing import List


def solve(penalty: List[int], m: int) -> List[int]:
    a = sorted(penalty)
    answer = []
    for k in range(1, len(a) + 1):
        total = 0
        for j in range(k):
            day = j // m + 1
            total += day * a[k - 1 - j]
        answer.append(total)
    return answer
