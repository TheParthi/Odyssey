import java.util.*;

class Solution {
    public int[] solve(int[] nums, int k) {
        int[] cnt = new int[k + 1];
        PriorityQueue<Integer> heap = new PriorityQueue<>();
        for (int v = 0; v <= k; v++) heap.add(v);
        int total = Math.max(0, nums.length - k + 1);
        int[] res = new int[total];
        int t = 0;
        for (int r = 0; r < nums.length; r++) {
            if (nums[r] <= k) cnt[nums[r]]++;
            if (r >= k && nums[r - k] <= k) {
                if (--cnt[nums[r - k]] == 0) heap.add(nums[r - k]);
            }
            if (r >= k - 1) {
                while (cnt[heap.peek()] > 0) heap.poll();
                res[t++] = heap.peek();
            }
        }
        return Arrays.copyOf(res, t);
    }
}
