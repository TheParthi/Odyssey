import java.util.*;

class Solution {
    public int solve(int[] sticks) {
        PriorityQueue<Long> heap = new PriorityQueue<>();
        for (int s : sticks) heap.add((long) s);
        long cost = 0;
        while (heap.size() > 1) {
            long a = heap.poll(), b = heap.poll();
            cost += a + b;
            heap.add(a + b);
        }
        return (int) cost;
    }
}
