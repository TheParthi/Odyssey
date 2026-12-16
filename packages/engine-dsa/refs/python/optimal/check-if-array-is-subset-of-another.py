from typing import List


def solve(arr1: List[int], arr2: List[int]) -> bool:
    stock = {}
    for y in arr2:
        stock[y] = stock.get(y, 0) + 1
    for x in arr1:
        if stock.get(x, 0) == 0:
            return False
        stock[x] -= 1
    return True
