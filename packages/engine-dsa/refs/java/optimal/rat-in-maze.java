import java.util.*;

class Solution {
    private static final int[][] MOVES = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
    private static final char[] NAMES = {'D', 'L', 'R', 'U'};
    private final List<String> out = new ArrayList<>();
    private int[][] grid;
    private boolean[][] seen;
    private int n;

    public String[] solve(int[][] grid) {
        this.grid = grid;
        n = grid.length;
        seen = new boolean[n][n];
        if (grid[0][0] == 1) go(0, 0, "");
        return out.toArray(new String[0]);
    }

    private void go(int r, int c, String path) {
        if (r == n - 1 && c == n - 1) { out.add(path); return; }
        seen[r][c] = true;
        for (int m = 0; m < 4; m++) {
            int y = r + MOVES[m][0], x = c + MOVES[m][1];
            if (y < 0 || y >= n || x < 0 || x >= n || grid[y][x] == 0 || seen[y][x]) continue;
            go(y, x, path + NAMES[m]);
        }
        seen[r][c] = false;
    }
}
