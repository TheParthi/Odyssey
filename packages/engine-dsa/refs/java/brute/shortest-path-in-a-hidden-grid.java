import java.util.*;

class Solution {
    public int solve(String[][] grid) {
        int rows = grid.length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int[][] dist = new int[rows][];
        for (int r = 0; r < rows; r++) {
            dist[r] = new int[grid[r].length];
            for (int c = 0; c < grid[r].length; c++) dist[r][c] = grid[r][c].equals("S") ? 0 : -1;
        }
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int r = 0; r < rows; r++) {
                for (int c = 0; c < grid[r].length; c++) {
                    if (dist[r][c] == -1) continue;
                    for (int[] d : dirs) {
                        int nr = r + d[0], nc = c + d[1];
                        if (nr >= 0 && nr < rows && nc >= 0 && nc < grid[nr].length && !grid[nr][nc].equals("#") && (dist[nr][nc] == -1 || dist[nr][nc] > dist[r][c] + 1)) {
                            dist[nr][nc] = dist[r][c] + 1;
                            changed = true;
                        }
                    }
                }
            }
        }
        int answer = -1;
        for (int r = 0; r < rows; r++) for (int c = 0; c < grid[r].length; c++) if (grid[r][c].equals("T")) answer = dist[r][c];
        return answer;
    }
}
