class Solution {
    private int[] heights;
    private int k;

    public int solve(int[] heights, int k) {
        this.heights = heights;
        this.k = k;
        return worst(heights.length - 1);
    }

    private int worst(int i) {
        if (i == 0) return 0;
        int best = Integer.MAX_VALUE;
        for (int j = Math.max(0, i - k); j < i; j++) {
            int cost = Math.max(worst(j), Math.abs(heights[i] - heights[j]));
            best = Math.min(best, cost);
        }
        return best;
    }
}
