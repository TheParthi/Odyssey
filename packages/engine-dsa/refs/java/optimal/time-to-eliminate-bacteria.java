import java.util.*;

class Solution {
    public int solve(int[] timeReq, int splitTime) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for (int t : timeReq) heap.add(t);
        while (heap.size() > 1) {
            heap.poll();
            int slow = heap.poll();
            heap.add(slow + splitTime);
        }
        return heap.peek();
    }
}
