from typing import List


def push(heap, x):
    heap.append(x)
    i = len(heap) - 1
    while i > 0 and heap[(i - 1) >> 1] < heap[i]:
        p = (i - 1) >> 1
        heap[p], heap[i] = heap[i], heap[p]
        i = p


def down(heap, i):
    while True:
        big = i
        l = 2 * i + 1
        r = l + 1
        if l < len(heap) and heap[l] > heap[big]:
            big = l
        if r < len(heap) and heap[r] > heap[big]:
            big = r
        if big == i:
            return
        heap[big], heap[i] = heap[i], heap[big]
        i = big


def solve(nums: List[int], k: int) -> int:
    heap = []
    for x in nums:
        if len(heap) < k:
            push(heap, x)
        elif x < heap[0]:
            heap[0] = x
            down(heap, 0)
    return heap[0]
