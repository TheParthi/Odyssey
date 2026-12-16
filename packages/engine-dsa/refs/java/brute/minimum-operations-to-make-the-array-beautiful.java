import java.util.*;

class Solution {
    int[] nums;
    int cap;
    long cost(int i, int prev) {
        if (i == nums.length) return 0;
        long best = -1;
        for (int v = prev; v < cap; v += prev) {
            if (v < nums[i]) continue;
            long sub = cost(i + 1, v);
            if (sub < 0) continue;
            long total = v - nums[i] + sub;
            if (best < 0 || total < best) best = total;
        }
        return best;
    }
    public int solve(int[] nums) {
        this.nums = nums;
        int mx = 0;
        for (int x : nums) mx = Math.max(mx, x);
        cap = 2 * mx;
        return (int) cost(1, nums[0]);
    }
}
