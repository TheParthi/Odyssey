import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
        for (int x : nums) {
            if (heap.size() < k) heap.add(x);
            else if (x < heap.peek()) {
                heap.poll();
                heap.add(x);
            }
        }
        return heap.peek();
    }
}
