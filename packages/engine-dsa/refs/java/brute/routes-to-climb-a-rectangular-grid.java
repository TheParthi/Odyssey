class Solution {
    private static final int MOD = 1000000007;
    private String[] grid;
    private int d, m;

    private int walk(int r, int c, boolean side) {
        int ways = r == 0 ? 1 : 0;
        for (int nc = 0; nc < m; nc++) {
            long dc = nc - c;
            if (!side && nc != c && grid[r].charAt(nc) == '.' && dc * dc <= (long) d * d)
                ways = (ways + walk(r, nc, true)) % MOD;
            if (r > 0 && grid[r - 1].charAt(nc) == '.' && dc * dc + 1 <= (long) d * d)
                ways = (ways + walk(r - 1, nc, false)) % MOD;
        }
        return ways;
    }

    public int solve(String[] grid, int d) {
        this.grid = grid;
        this.d = d;
        int n = grid.length;
        m = grid[0].length();
        int total = 0;
        for (int c = 0; c < m; c++)
            if (grid[n - 1].charAt(c) == '.') total = (total + walk(n - 1, c, false)) % MOD;
        return total;
    }
}
