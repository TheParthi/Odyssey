import java.util.*;

class Solution {
    private boolean same(List<int[]> a, List<int[]> b) {
        if (a.size() != b.size()) return false;
        int dy = b.get(0)[0] - a.get(0)[0], dx = b.get(0)[1] - a.get(0)[1];
        for (int[] p : a) {
            boolean found = false;
            for (int[] q : b) if (q[0] == p[0] + dy && q[1] == p[1] + dx) { found = true; break; }
            if (!found) return false;
        }
        return true;
    }

    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        boolean[][] seen = new boolean[rows][cols];
        List<List<int[]>> islands = new ArrayList<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1 || seen[r][c]) continue;
                seen[r][c] = true;
                List<int[]> cells = new ArrayList<>();
                cells.add(new int[] { r, c });
                for (int i = 0; i < cells.size(); i++) {
                    int y = cells.get(i)[0], x = cells.get(i)[1];
                    for (int[] d : dirs) {
                        int ny = y + d[0], nx = x + d[1];
                        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1 && !seen[ny][nx]) {
                            seen[ny][nx] = true;
                            cells.add(new int[] { ny, nx });
                        }
                    }
                }
                islands.add(cells);
            }
        }
        int distinct = 0;
        for (int i = 0; i < islands.size(); i++) {
            boolean repeat = false;
            for (int j = 0; j < i; j++) if (same(islands.get(i), islands.get(j))) repeat = true;
            if (!repeat) distinct++;
        }
        return distinct;
    }
}
