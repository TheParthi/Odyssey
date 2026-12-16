import java.util.*;

class Solution {
    private int[] cost;
    private int n;
    private int bestCount;
    private int bestCost;

    public int solve(int[] nums) {
        n = nums.length;
        cost = new int[n];
        for (int i = 1; i < n - 1; i++) {
            cost[i] = Math.max(0, Math.max(nums[i - 1], nums[i + 1]) + 1 - nums[i]);
        }
        bestCount = -1;
        bestCost = 0;
        go(1, 0, 0);
        return bestCost;
    }

    private void go(int i, int count, int spent) {
        if (i >= n - 1) {
            if (count > bestCount || (count == bestCount && spent < bestCost)) {
                bestCount = count;
                bestCost = spent;
            }
            return;
        }
        go(i + 1, count, spent);
        go(i + 2, count + 1, spent + cost[i]);
    }
}
