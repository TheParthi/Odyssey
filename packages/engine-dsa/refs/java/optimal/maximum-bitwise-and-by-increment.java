import java.util.*;

class Solution {
    int top;

    long cost(long x, long target) {
        long y = x;
        for (int c = top - 1; c >= 0; c--) {
            if (((target >> c) & 1) == 1 && ((y >> c) & 1) == 0) y = ((y >> c) | 1) << c;
        }
        return y - x;
    }

    public int solve(int[] nums, int k, int m) {
        long mx = 0;
        for (int v : nums) mx = Math.max(mx, v);
        top = 0;
        while ((1L << top) <= mx + k) top++;
        long ans = 0;
        long[] costs = new long[nums.length];
        for (int b = top - 1; b >= 0; b--) {
            long target = ans | (1L << b);
            for (int i = 0; i < nums.length; i++) costs[i] = cost(nums[i], target);
            Arrays.sort(costs);
            long spend = 0;
            for (int i = 0; i < m; i++) spend += costs[i];
            if (spend <= k) ans = target;
        }
        return (int) ans;
    }
}
