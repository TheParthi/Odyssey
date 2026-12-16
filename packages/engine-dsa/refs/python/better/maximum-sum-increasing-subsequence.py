from typing import List


def solve(arr: List[int]) -> int:
    n = len(arr)
    best = list(arr)
    answer = 0
    for i in range(n):
        for j in range(i):
            if arr[j] < arr[i] and best[j] + arr[i] > best[i]:
                best[i] = best[j] + arr[i]
        answer = max(answer, best[i])
    return answer
