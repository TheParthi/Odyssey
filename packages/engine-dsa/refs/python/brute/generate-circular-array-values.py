from typing import List


def solve(arr: List[int], steps: List[int], startIndex: int) -> List[int]:
    def circular(start):
        i = start
        while True:
            jump = yield arr[i]
            for _ in range(abs(jump)):
                if jump > 0:
                    i = 0 if i + 1 == len(arr) else i + 1
                else:
                    i = len(arr) - 1 if i == 0 else i - 1

    gen = circular(startIndex)
    out = [next(gen)]
    for step in steps:
        out.append(gen.send(step))
    return out
