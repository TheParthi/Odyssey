import java.util.*;

class Solution {
    public int[][] solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int[][] ans = new int[rows][cols];
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                boolean[][] seen = new boolean[rows][cols];
                seen[r][c] = true;
                List<int[]> level = new ArrayList<>();
                level.add(new int[] { r, c });
                int d = 0;
                while (true) {
                    boolean hit = false;
                    for (int[] p : level) if (grid[p[0]][p[1]] == 1) { hit = true; break; }
                    if (hit) break;
                    List<int[]> next = new ArrayList<>();
                    for (int[] p : level) {
                        for (int[] dd : dirs) {
                            int ny = p[0] + dd[0], nx = p[1] + dd[1];
                            if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && !seen[ny][nx]) {
                                seen[ny][nx] = true;
                                next.add(new int[] { ny, nx });
                            }
                        }
                    }
                    level = next;
                    d++;
                }
                ans[r][c] = d;
            }
        }
        return ans;
    }
}
