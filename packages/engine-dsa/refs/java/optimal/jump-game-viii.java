import java.util.*;

class Solution {
    public int solve(int[] nums, int[] costs) {
        int n = nums.length;
        int[] up = new int[n], down = new int[n], tall = new int[n], low = new int[n];
        int ts = 0, ls = 0;
        for (int i = n - 1; i >= 0; i--) {
            while (ts > 0 && nums[tall[ts - 1]] < nums[i]) ts--;
            up[i] = ts > 0 ? tall[ts - 1] : -1;
            tall[ts++] = i;
            while (ls > 0 && nums[low[ls - 1]] >= nums[i]) ls--;
            down[i] = ls > 0 ? low[ls - 1] : -1;
            low[ls++] = i;
        }
        long[] best = new long[n];
        Arrays.fill(best, Long.MAX_VALUE / 4);
        best[0] = 0;
        for (int i = 0; i < n; i++) {
            if (up[i] != -1) best[up[i]] = Math.min(best[up[i]], best[i] + costs[up[i]]);
            if (down[i] != -1) best[down[i]] = Math.min(best[down[i]], best[i] + costs[down[i]]);
        }
        return (int) best[n - 1];
    }
}
