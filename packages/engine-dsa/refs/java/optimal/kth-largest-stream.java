import java.util.*;

class Solution {
    public int[] solve(int k, int[] nums, int[] adds) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for (int x : nums) {
            heap.add(x);
            if (heap.size() > k) heap.poll();
        }
        int[] out = new int[adds.length];
        for (int i = 0; i < adds.length; i++) {
            heap.add(adds[i]);
            if (heap.size() > k) heap.poll();
            out[i] = heap.peek();
        }
        return out;
    }
}
