import java.util.*;

class Solution {
    public int solve(int[][] grid, int k) {
        int m = grid.length, n = grid[0].length;
        int target = Integer.MIN_VALUE;
        for (int[] row : grid) for (int v : row) target = Math.max(target, v);
        Set<Integer> failed = new HashSet<>();
        while (true) {
            int[][] cur = new int[m][];
            for (int r = 0; r < m; r++) cur[r] = grid[r].clone();
            int ops = 0, bad = -1;
            for (int r = 0; r <= m - k && bad < 0; r++) {
                for (int c = 0; c <= n - k && bad < 0; c++) {
                    int x = target - cur[r][c];
                    if (x < 0) {
                        bad = r * n + c;
                    } else if (x > 0) {
                        ops += x;
                        for (int i = r; i < r + k; i++) {
                            for (int j = c; j < c + k; j++) cur[i][j] += x;
                        }
                    }
                }
            }
            for (int r = 0; r < m && bad < 0; r++) {
                for (int c = 0; c < n && bad < 0; c++) {
                    if (cur[r][c] != target) bad = r * n + c;
                }
            }
            if (bad < 0) return ops;
            int over = cur[bad / n][bad % n] - target;
            if (over < 0 || failed.contains(bad)) return -1;
            failed.add(bad);
            target += over;
        }
    }
}
