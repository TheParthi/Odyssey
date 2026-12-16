import java.util.*;

class Solution {
    public int solve(int[] nums, int target) {
        PriorityQueue<Long> heap = new PriorityQueue<>();
        for (int v : nums) heap.add((long) v);
        int ops = 0;
        while (heap.size() >= 2 && heap.peek() < target) {
            long x = heap.poll(), y = heap.poll();
            heap.add(2 * x + y);
            ops++;
        }
        return heap.peek() < target ? -1 : ops;
    }
}
