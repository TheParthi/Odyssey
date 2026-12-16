import heapq
from typing import List


class Solution:
    def __init__(self):
        self.videos = {}
        self.free = []
        self.next_id = 0

    def upload(self, a1: str) -> int:
        if self.free:
            vid = heapq.heappop(self.free)
        else:
            vid = self.next_id
            self.next_id += 1
        self.videos[vid] = [a1, 0, 0, 0]
        return vid

    def watch(self, a1: int, a2: int, a3: int) -> str:
        v = self.videos.get(a1)
        if v is None:
            return "-1"
        v[1] += 1
        end = min(a3, len(v[0]) - 1) + 1
        return v[0][a2:end]

    def like(self, a1: int) -> None:
        v = self.videos.get(a1)
        if v is not None:
            v[2] += 1

    def dislike(self, a1: int) -> None:
        v = self.videos.get(a1)
        if v is not None:
            v[3] += 1

    def likes(self, a1: int) -> List[int]:
        v = self.videos.get(a1)
        if v is None:
            return [-1]
        return [v[2], v[3]]

    def views(self, a1: int) -> int:
        v = self.videos.get(a1)
        return -1 if v is None else v[1]

    def remove(self, a1: int) -> None:
        if a1 in self.videos:
            del self.videos[a1]
            heapq.heappush(self.free, a1)
