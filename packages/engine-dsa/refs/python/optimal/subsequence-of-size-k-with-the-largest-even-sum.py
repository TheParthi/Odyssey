from typing import List


def solve(nums: List[int], k: int) -> int:
    a = sorted(nums, reverse=True)
    s = 0
    min_odd_in = min_even_in = max_odd_out = max_even_out = -1
    for i in range(k):
        s += a[i]
        if a[i] % 2 == 1:
            min_odd_in = a[i]
        else:
            min_even_in = a[i]
    if s % 2 == 0:
        return s
    for i in range(k, len(a)):
        if a[i] % 2 == 1 and max_odd_out == -1:
            max_odd_out = a[i]
        elif a[i] % 2 == 0 and max_even_out == -1:
            max_even_out = a[i]
    best = -1
    if max_even_out != -1:
        best = max(best, s - min_odd_in + max_even_out)
    if min_even_in != -1 and max_odd_out != -1:
        best = max(best, s - min_even_in + max_odd_out)
    return best
