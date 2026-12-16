class Solution {
    int[][] c; int k;
    long paint(int i, int prev) {
        if (i == c.length) return 0;
        long best = Long.MAX_VALUE / 4;
        for (int col = 0; col < k; col++) if (col != prev) best = Math.min(best, c[i][col] + paint(i + 1, col));
        return best;
    }
    public int solve(int[][] costs) { c = costs; k = costs[0].length; return (int) paint(0, -1); }
}
