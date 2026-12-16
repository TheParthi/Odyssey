import java.util.*;

class Solution {
    public int[][] solve(int[][] heights) {
        int rows = heights.length, cols = heights[0].length;
        boolean[][] pac = new boolean[rows][cols], atl = new boolean[rows][cols];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                pac[r][c] = r == 0 || c == 0;
                atl[r][c] = r == rows - 1 || c == cols - 1;
            }
        }
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < cols; c++) {
                    for (int[] d : dirs) {
                        int nr = r + d[0], nc = c + d[1];
                        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || heights[nr][nc] > heights[r][c]) continue;
                        if (pac[nr][nc] && !pac[r][c]) { pac[r][c] = true; changed = true; }
                        if (atl[nr][nc] && !atl[r][c]) { atl[r][c] = true; changed = true; }
                    }
                }
            }
        }
        List<int[]> both = new ArrayList<>();
        for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) if (pac[r][c] && atl[r][c]) both.add(new int[]{r, c});
        return both.toArray(new int[0][]);
    }
}
