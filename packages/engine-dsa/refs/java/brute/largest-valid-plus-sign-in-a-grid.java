class Solution {
    public int solve(int n, int[][] mines) {
        int[][] grid = new int[n][n];
        for (int[] row : grid) java.util.Arrays.fill(row, 1);
        for (int[] m : mines) grid[m[0]][m[1]] = 0;
        int best = 0;
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                int k = 0;
                while (r - k >= 0 && r + k < n && c - k >= 0 && c + k < n && grid[r - k][c] == 1
                        && grid[r + k][c] == 1 && grid[r][c - k] == 1 && grid[r][c + k] == 1) k++;
                best = Math.max(best, k);
            }
        }
        return best;
    }
}
