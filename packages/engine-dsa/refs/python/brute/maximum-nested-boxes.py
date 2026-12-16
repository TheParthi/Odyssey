from typing import List


def solve(boxes: List[List[int]]) -> int:
    n = len(boxes)

    def longest(i: int) -> int:
        best = 1
        for j in range(n):
            if boxes[j][0] > boxes[i][0] and boxes[j][1] > boxes[i][1]:
                best = max(best, 1 + longest(j))
        return best

    answer = 0
    for i in range(n):
        answer = max(answer, longest(i))
    return answer
