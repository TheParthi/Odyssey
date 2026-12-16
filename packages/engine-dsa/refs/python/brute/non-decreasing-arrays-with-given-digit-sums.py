from typing import List


def solve(digitSum: List[int]) -> int:
    lists = [[v for v in range(5001) if sum(int(c) for c in str(v)) == t] for t in digitSum]

    def place(pos: int, low: int) -> int:
        if pos == len(lists):
            return 1
        ways = 0
        for value in lists[pos]:
            if value >= low:
                ways += place(pos + 1, value)
        return ways

    return place(0, 0) % 1000000007
