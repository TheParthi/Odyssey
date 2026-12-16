import java.util.*;

class Solution {
    private int[] h, memo;
    private int k;

    private int cost(int i) {
        if (i == 0) return 0;
        if (memo[i] != -1) return memo[i];
        int best = Integer.MAX_VALUE;
        for (int j = 1; j <= k && j <= i; j++) best = Math.min(best, cost(i - j) + Math.abs(h[i] - h[i - j]));
        memo[i] = best;
        return best;
    }

    public int solve(int[] heights, int k) {
        h = heights;
        this.k = k;
        memo = new int[heights.length];
        Arrays.fill(memo, -1);
        return cost(heights.length - 1);
    }
}
