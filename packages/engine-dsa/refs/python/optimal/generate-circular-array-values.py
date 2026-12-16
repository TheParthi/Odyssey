from typing import List


def solve(arr: List[int], steps: List[int], startIndex: int) -> List[int]:
    def circular(start):
        i = start
        while True:
            jump = yield arr[i]
            i = (i + jump) % len(arr)

    gen = circular(startIndex)
    out = [next(gen)]
    for step in steps:
        out.append(gen.send(step))
    return out
