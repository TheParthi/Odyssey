from typing import List


def solve(roll: List[int], marks: List[int]) -> List[List[int]]:
    table = []
    for i in range(len(roll)):
        j = len(table)
        while j > 0 and table[j - 1][0] > roll[i]:
            j -= 1
        table.insert(j, [roll[i], marks[i]])
    return table
