import java.util.*;

class Solution {
    public int solve(String[][] land) {
        int rows = land.length, cols = land[0].length;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        boolean[][] wet = new boolean[rows][cols], seen = new boolean[rows][cols];
        List<int[]> here = new ArrayList<>();
        for (int i = 0; i < rows; i++)
            for (int j = 0; j < cols; j++) {
                wet[i][j] = land[i][j].equals("*");
                if (land[i][j].equals("S")) {
                    seen[i][j] = true;
                    here.add(new int[]{i, j});
                }
            }
        int time = 0;
        while (!here.isEmpty()) {
            time++;
            boolean[][] spread = new boolean[rows][cols];
            for (int r = 0; r < rows; r++) spread[r] = wet[r].clone();
            for (int r = 0; r < rows; r++)
                for (int c = 0; c < cols; c++) {
                    if (wet[r][c] || !(land[r][c].equals(".") || land[r][c].equals("S"))) continue;
                    for (int[] d : dirs) {
                        int y = r + d[0], x = c + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && wet[y][x]) { spread[r][c] = true; break; }
                    }
                }
            List<int[]> next = new ArrayList<>();
            for (int[] p : here)
                for (int[] d : dirs) {
                    int y = p[0] + d[0], x = p[1] + d[1];
                    if (y < 0 || y >= rows || x < 0 || x >= cols || seen[y][x]) continue;
                    if (land[y][x].equals("D")) return time;
                    if (land[y][x].equals(".") && !spread[y][x]) {
                        seen[y][x] = true;
                        next.add(new int[]{y, x});
                    }
                }
            wet = spread;
            here = next;
        }
        return -1;
    }
}
