from typing import List


def solve(penalty: List[int], m: int) -> List[int]:
    a = sorted(penalty)
    answer = []
    prefix = 0
    for k in range(1, len(a) + 1):
        prefix += a[k - 1]
        earlier = answer[k - m - 1] if k > m else 0
        answer.append(prefix + earlier)
    return answer
