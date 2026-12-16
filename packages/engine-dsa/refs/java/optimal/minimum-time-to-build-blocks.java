import java.util.*;

class Solution {
    public int solve(int[] blocks, int split) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for (int b : blocks) heap.add(b);
        while (heap.size() > 1) {
            heap.poll();
            int b = heap.poll();
            heap.add(b + split);
        }
        return heap.peek();
    }
}
