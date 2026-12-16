import java.util.*;

class Solution {
    private int[] h, memo;

    private int cost(int i) {
        if (i == 0) return 0;
        if (memo[i] != -1) return memo[i];
        int best = cost(i - 1) + Math.abs(h[i] - h[i - 1]);
        if (i > 1) best = Math.min(best, cost(i - 2) + Math.abs(h[i] - h[i - 2]));
        memo[i] = best;
        return best;
    }

    public int solve(int[] heights) {
        h = heights;
        memo = new int[heights.length];
        Arrays.fill(memo, -1);
        return cost(heights.length - 1);
    }
}
