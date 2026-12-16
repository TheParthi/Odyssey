from typing import Any, List, Optional


def solve(intervals: List[List[int]]) -> int:
    kept = 0
    free_from = float("-inf")
    for s, e in sorted(intervals, key=lambda iv: iv[1]):
        if s >= free_from:
            kept += 1
            free_from = e
    return len(intervals) - kept