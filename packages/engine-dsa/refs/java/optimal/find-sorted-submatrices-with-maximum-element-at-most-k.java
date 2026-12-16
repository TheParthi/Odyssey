class Solution {
    public int solve(int[][] grid, int k) {
        int m = grid.length, n = grid[0].length;
        int[][] run = new int[m][n];
        for (int i = 0; i < m; i++)
            for (int j = n - 1; j >= 0; j--) {
                if (grid[i][j] > k) run[i][j] = 0;
                else if (j + 1 < n && grid[i][j] >= grid[i][j + 1]) run[i][j] = run[i][j + 1] + 1;
                else run[i][j] = 1;
            }
        long total = 0;
        int[] st = new int[m];
        long[] acc = new long[m];
        for (int j = 0; j < n; j++) {
            int sp = 0;
            for (int i = 0; i < m; i++) {
                while (sp > 0 && run[st[sp - 1]][j] >= run[i][j]) sp--;
                long cur = sp == 0 ? (long) run[i][j] * (i + 1) : acc[sp - 1] + (long) run[i][j] * (i - st[sp - 1]);
                st[sp] = i; acc[sp] = cur; sp++;
                total += cur;
            }
        }
        return (int) total;
    }
}
