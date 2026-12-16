import java.util.*;

class Solution {
    private int[] h;
    private int k;

    private int cost(int i) {
        if (i == 0) return 0;
        int best = Integer.MAX_VALUE;
        for (int j = 1; j <= k && j <= i; j++) best = Math.min(best, cost(i - j) + Math.abs(h[i] - h[i - j]));
        return best;
    }

    public int solve(int[] heights, int k) {
        h = heights;
        this.k = k;
        return cost(heights.length - 1);
    }
}
