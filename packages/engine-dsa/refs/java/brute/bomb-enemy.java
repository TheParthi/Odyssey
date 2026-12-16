import java.util.*;

class Solution {
    public int solve(String[][] grid) {
        int m = grid.length, n = grid[0].length;
        int best = 0;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                if (!grid[i][j].equals("0")) continue;
                int kills = 0;
                for (int r = i - 1; r >= 0 && !grid[r][j].equals("W"); r--) if (grid[r][j].equals("E")) kills++;
                for (int r = i + 1; r < m && !grid[r][j].equals("W"); r++) if (grid[r][j].equals("E")) kills++;
                for (int c = j - 1; c >= 0 && !grid[i][c].equals("W"); c--) if (grid[i][c].equals("E")) kills++;
                for (int c = j + 1; c < n && !grid[i][c].equals("W"); c++) if (grid[i][c].equals("E")) kills++;
                best = Math.max(best, kills);
            }
        return best;
    }
}
