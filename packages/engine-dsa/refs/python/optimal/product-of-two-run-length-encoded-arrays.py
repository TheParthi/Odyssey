from typing import List


def solve(encoded1: List[List[int]], encoded2: List[List[int]]) -> List[List[int]]:
    ans = []
    i = j = 0
    left1, left2 = encoded1[0][1], encoded2[0][1]
    while i < len(encoded1):
        take = min(left1, left2)
        p = encoded1[i][0] * encoded2[j][0]
        if ans and ans[-1][0] == p:
            ans[-1][1] += take
        else:
            ans.append([p, take])
        left1 -= take
        left2 -= take
        if left1 == 0:
            i += 1
            left1 = encoded1[i][1] if i < len(encoded1) else 0
        if left2 == 0:
            j += 1
            left2 = encoded2[j][1] if j < len(encoded2) else 0
    return ans
