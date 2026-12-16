from typing import List


def solve(arr: List[int]) -> List[float]:
    srt = []
    medians = []
    for x in arr:
        pos = len(srt)
        while pos > 0 and srt[pos - 1] > x:
            pos -= 1
        srt.insert(pos, x)
        m = len(srt)
        if m % 2 == 1:
            medians.append(srt[(m - 1) // 2])
        else:
            medians.append((srt[m // 2 - 1] + srt[m // 2]) / 2)
    return medians
