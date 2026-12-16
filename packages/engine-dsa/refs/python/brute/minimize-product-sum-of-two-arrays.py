from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    n = len(nums1)
    used = [False] * n
    best = [None]

    def place(pos: int, s: int) -> None:
        if pos == n:
            if best[0] is None or s < best[0]:
                best[0] = s
            return
        for i in range(n):
            if used[i]:
                continue
            used[i] = True
            place(pos + 1, s + nums1[i] * nums2[pos])
            used[i] = False

    place(0, 0)
    return best[0]
