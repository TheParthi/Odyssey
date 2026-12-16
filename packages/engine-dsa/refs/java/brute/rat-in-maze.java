import java.util.*;

class Solution {
    private int[][] grid;
    private boolean[][] seen;
    private final List<String> out = new ArrayList<>();

    private void go(int r, int c, String path) {
        int n = grid.length;
        if (r < 0 || r >= n || c < 0 || c >= n) return;
        if (grid[r][c] == 0 || seen[r][c]) return;
        if (r == n - 1 && c == n - 1) {
            out.add(path);
            return;
        }
        seen[r][c] = true;
        go(r - 1, c, path + "U");
        go(r, c + 1, path + "R");
        go(r + 1, c, path + "D");
        go(r, c - 1, path + "L");
        seen[r][c] = false;
    }

    public String[] solve(int[][] grid) {
        this.grid = grid;
        seen = new boolean[grid.length][grid.length];
        go(0, 0, "");
        Collections.sort(out);
        return out.toArray(new String[0]);
    }
}
