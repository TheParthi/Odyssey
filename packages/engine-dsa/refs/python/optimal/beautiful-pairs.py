from typing import List


def solve(nums1: List[int], nums2: List[int]) -> List[int]:
    seen = {}
    dup = None
    for j in range(len(nums1)):
        key = (nums1[j], nums2[j])
        if key in seen:
            i = seen[key]
            if dup is None or i < dup[0]:
                dup = [i, j]
        else:
            seen[key] = j
    if dup is not None:
        return dup
    pts = sorted(([nums1[k], nums2[k], k] for k in range(len(nums1))), key=lambda p: p[0])

    def rec(lo, hi):
        if hi - lo <= 1:
            return (1000000, -1, -1)
        mid = (lo + hi) >> 1
        mid_x = pts[mid][0]
        best = min(rec(lo, mid), rec(mid, hi))
        strip = sorted((p for p in pts[lo:hi] if abs(p[0] - mid_x) <= best[0]), key=lambda p: p[1])
        for a in range(len(strip)):
            for b in range(a + 1, len(strip)):
                if strip[b][1] - strip[a][1] > best[0]:
                    break
                d = abs(strip[a][0] - strip[b][0]) + strip[b][1] - strip[a][1]
                cand = (d, min(strip[a][2], strip[b][2]), max(strip[a][2], strip[b][2]))
                if cand < best:
                    best = cand
        return best

    res = rec(0, len(pts))
    return [res[1], res[2]]
