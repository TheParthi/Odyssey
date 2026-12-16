import java.util.*;

class Solution {
    private long cost(int[] a, boolean rev) {
        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
        long ops = 0;
        for (int t = 0; t < a.length; t++) {
            int x = rev ? a[a.length - 1 - t] : a[t];
            heap.add(x);
            if (heap.peek() > x) { ops += heap.poll() - x; heap.add(x); }
        }
        return ops;
    }
    public int solve(int[] nums) {
        return (int) Math.min(cost(nums, false), cost(nums, true));
    }
}
