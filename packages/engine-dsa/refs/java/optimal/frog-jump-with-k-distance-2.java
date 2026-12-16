class Solution {
    public int solve(int[] heights, int k) {
        int n = heights.length;
        int[] best = new int[n];
        for (int i = 1; i < n; i++) {
            int low = Integer.MAX_VALUE;
            for (int j = Math.max(0, i - k); j < i; j++) {
                int cost = Math.max(best[j], Math.abs(heights[i] - heights[j]));
                if (cost < low) low = cost;
            }
            best[i] = low;
        }
        return best[n - 1];
    }
}
