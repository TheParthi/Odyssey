import java.util.*;

class Solution {
    public int solve(int[] nums, int k, int m) {
        int maxValue = 0;
        for (int x : nums) maxValue = Math.max(maxValue, x);
        int top = 0;
        while ((1L << top) <= (long) maxValue + k) top++;
        for (int v = (1 << top) - 1; v > 0; v--) {
            int[] costs = new int[nums.length];
            for (int i = 0; i < nums.length; i++) costs[i] = cost(nums[i], v, top);
            Arrays.sort(costs);
            long spend = 0;
            for (int i = 0; i < m; i++) spend += costs[i];
            if (spend <= k) return v;
        }
        return 0;
    }

    private int cost(int x, int target, int top) {
        int y = x;
        for (int c = top - 1; c >= 0; c--) {
            if (((target >> c) & 1) == 1 && ((y >> c) & 1) == 0) {
                y = ((y >> c) | 1) << c;
            }
        }
        return y - x;
    }
}
