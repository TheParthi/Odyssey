from typing import List


def solve(nums1: List[int], nums2: List[int]) -> int:
    a = list(nums1)
    b = list(nums2)
    all_values = a + b
    for v in all_values:
        if all_values.count(v) % 2 == 1:
            return -1

    def surplus(frm: List[int], other: List[int]) -> int:
        for i, x in enumerate(frm):
            if frm.count(x) > other.count(x):
                return i
        return -1

    cost = 0
    i = surplus(a, b)
    while i != -1:
        j = surplus(b, a)
        a[i], b[j] = b[j], a[i]
        cost += 1
        i = surplus(a, b)
    return cost
