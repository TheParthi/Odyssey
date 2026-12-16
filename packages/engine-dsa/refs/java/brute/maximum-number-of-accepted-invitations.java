import java.util.*;

class Solution {
    private int[][] g;
    private boolean[] taken;
    private int m, n;

    public int solve(int[][] grid) {
        g = grid;
        m = grid.length;
        n = grid[0].length;
        taken = new boolean[n];
        return best(0);
    }

    private int best(int i) {
        if (i == m) return 0;
        int most = best(i + 1);
        for (int j = 0; j < n; j++) {
            if (g[i][j] == 1 && !taken[j]) {
                taken[j] = true;
                most = Math.max(most, 1 + best(i + 1));
                taken[j] = false;
            }
        }
        return most;
    }
}
