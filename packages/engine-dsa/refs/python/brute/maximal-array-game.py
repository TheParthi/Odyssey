from typing import List


def solve(arr: List[int]) -> int:
    def edge(l, r):
        if l > r:
            return 0
        take_left = arr[l] - edge(l + 1, r)
        take_right = arr[r] - edge(l, r - 1)
        return max(take_left, take_right)

    total = sum(arr)
    return (total + edge(0, len(arr) - 1)) // 2
