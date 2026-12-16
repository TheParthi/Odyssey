import java.util.*;

class Solution {
    public int solve(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        // head = highest count, ties broken by the smaller value
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) ->
            a[0] != b[0] ? Integer.compare(b[0], a[0]) : Integer.compare(a[1], b[1]));
        int total = 0;
        for (int i = 0; i < nums.length; i++) {
            int c = count.merge(nums[i], 1, Integer::sum);
            heap.add(new int[] { c, nums[i] });
            if (i >= k) {
                int out = nums[i - k];
                int oc = count.merge(out, -1, Integer::sum);
                if (oc > 0) heap.add(new int[] { oc, out });
            }
            if (i >= k - 1) {
                while (heap.peek()[0] != count.getOrDefault(heap.peek()[1], 0)) heap.poll();
                total += heap.peek()[0] * heap.peek()[1];
            }
        }
        return total;
    }
}
