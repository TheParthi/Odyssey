from typing import List


def solve(plates: List[int]) -> int:
    n = len(plates)

    def can_finish(k: int, need: List[int], i: int, stacks: List[List[int]], w: int) -> bool:
        st = [list(s) for s in stacks]
        done = w
        while st and done < k and st[0][-1] == need[done]:
            st[0].pop()
            done += 1
            if not st[0]:
                st.pop(0)
        if i == k:
            return done == k
        for j in range(len(st) + 1):
            if j < len(st) and st[j][-1] < plates[i]:
                continue
            nxt = [list(s) for s in st]
            if j == len(nxt):
                nxt.append([])
            nxt[j].append(plates[i])
            if can_finish(k, need, i + 1, nxt, done):
                return True
        return False

    for k in range(2, n + 1):
        need = sorted(plates[:k])
        if not can_finish(k, need, 0, [], 0):
            return k - 1
    return n
