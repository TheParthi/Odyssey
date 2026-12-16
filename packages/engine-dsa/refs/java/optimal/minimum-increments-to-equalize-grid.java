class Solution {
    public int solve(int[][] grid, int k) {
        int m = grid.length, n = grid[0].length;
        long top = Long.MIN_VALUE;
        for (int[] row : grid) for (int x : row) top = Math.max(top, x);
        long[][] P = new long[m + 1][n + 1];
        long ops = 0, tiles = 0, low = Long.MAX_VALUE;
        Long shift = null;
        for (int r = 0; r < m; r++) {
            for (int c = 0; c < n; c++) {
                int r1 = Math.max(0, r - k + 1), c1 = Math.max(0, c - k + 1);
                long base = P[r][c + 1] + P[r + 1][c] - P[r][c];
                long need = top - grid[r][c] - (base - P[r1][c + 1] - P[r + 1][c1] + P[r1][c1]);
                if (r <= m - k && c <= n - k) {
                    P[r + 1][c + 1] = base + need;
                    ops += need;
                    if (r % k == 0 && c % k == 0) {
                        tiles++;
                        low = Math.min(low, need);
                    } else if (need < 0) {
                        return -1;
                    }
                } else {
                    P[r + 1][c + 1] = base;
                    if (r < m - m % k && c < n - n % k) {
                        if (need != 0) return -1;
                    } else if (shift == null) {
                        shift = -need;
                    } else if (shift != -need) {
                        return -1;
                    }
                }
            }
        }
        if (shift == null) shift = -low;
        if (low + shift < 0) return -1;
        return (int) (ops + shift * tiles);
    }
}
