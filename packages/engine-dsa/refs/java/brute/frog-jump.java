import java.util.*;

class Solution {
    private int[] h;

    private int cost(int i) {
        if (i == 0) return 0;
        int best = cost(i - 1) + Math.abs(h[i] - h[i - 1]);
        if (i > 1) best = Math.min(best, cost(i - 2) + Math.abs(h[i] - h[i - 2]));
        return best;
    }

    public int solve(int[] heights) {
        h = heights;
        return cost(heights.length - 1);
    }
}
