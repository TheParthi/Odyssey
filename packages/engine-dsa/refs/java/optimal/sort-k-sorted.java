import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        int[] out = new int[nums.length];
        int w = 0;
        for (int x : nums) {
            heap.add(x);
            if (heap.size() > k) out[w++] = heap.poll();
        }
        while (!heap.isEmpty()) out[w++] = heap.poll();
        return out;
    }
}
