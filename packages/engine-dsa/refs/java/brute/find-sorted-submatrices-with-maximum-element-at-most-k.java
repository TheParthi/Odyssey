class Solution {
    public int solve(int[][] grid, int k) {
        int m = grid.length, n = grid[0].length;
        long total = 0;
        for (int r1 = 0; r1 < m; r1++) {
            for (int c1 = 0; c1 < n; c1++) {
                int limit = n - c1;
                for (int r2 = r1; r2 < m; r2++) {
                    int[] row = grid[r2];
                    int w = 0;
                    while (c1 + w < n && row[c1 + w] <= k && (w == 0 || row[c1 + w - 1] >= row[c1 + w])) w++;
                    limit = Math.min(limit, w);
                    if (limit == 0) break;
                    total += limit;
                }
            }
        }
        return (int) total;
    }
}
