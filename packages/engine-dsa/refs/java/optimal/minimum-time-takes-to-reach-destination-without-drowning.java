import java.util.*;

class Solution {
    public int solve(String[][] land) {
        int rows = land.length, cols = land[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int NEVER = Integer.MAX_VALUE;
        int[][] flood = new int[rows][cols];
        int[][] time = new int[rows][cols];
        ArrayDeque<int[]> q = new ArrayDeque<>();
        int sr = 0, sc = 0;
        for (int i = 0; i < rows; i++) {
            for (int j = 0; j < cols; j++) {
                time[i][j] = -1;
                if (land[i][j].equals("*")) {
                    flood[i][j] = 0;
                    q.add(new int[] { i, j });
                } else flood[i][j] = NEVER;
                if (land[i][j].equals("S")) {
                    sr = i;
                    sc = j;
                }
            }
        }
        while (!q.isEmpty()) {
            int[] t = q.poll();
            for (int[] d : dirs) {
                int y = t[0] + d[0], x = t[1] + d[1];
                if (y >= 0 && y < rows && x >= 0 && x < cols && flood[y][x] == NEVER && (land[y][x].equals(".") || land[y][x].equals("S"))) {
                    flood[y][x] = flood[t[0]][t[1]] + 1;
                    q.add(new int[] { y, x });
                }
            }
        }
        time[sr][sc] = 0;
        q.add(new int[] { sr, sc });
        while (!q.isEmpty()) {
            int[] t = q.poll();
            int r = t[0], c = t[1];
            if (land[r][c].equals("D")) return time[r][c];
            for (int[] d : dirs) {
                int y = r + d[0], x = c + d[1];
                if (y < 0 || y >= rows || x < 0 || x >= cols || time[y][x] != -1) continue;
                if (land[y][x].equals("D") || (land[y][x].equals(".") && flood[y][x] > time[r][c] + 1)) {
                    time[y][x] = time[r][c] + 1;
                    q.add(new int[] { y, x });
                }
            }
        }
        return -1;
    }
}
