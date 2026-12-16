import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        Map<Integer, Integer> cnt = new HashMap<>();
        PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> a[0] != b[0] ? Integer.compare(b[0], a[0]) : Integer.compare(a[1], b[1]));
        int[] out = new int[Math.max(0, nums.length - k + 1)];
        for (int i = 0; i < nums.length; i++) {
            cnt.merge(nums[i], 1, Integer::sum);
            heap.add(new int[] {cnt.get(nums[i]), nums[i]});
            if (i >= k) {
                int old = nums[i - k];
                int c = cnt.merge(old, -1, Integer::sum);
                if (c > 0) heap.add(new int[] {c, old});
            }
            if (i >= k - 1) {
                while (heap.peek()[0] != cnt.getOrDefault(heap.peek()[1], 0)) heap.poll();
                out[i - k + 1] = heap.peek()[1];
            }
        }
        return out;
    }
}
