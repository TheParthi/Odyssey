import java.util.*;

class Solution {
    private String[] grid;
    private int R, C;

    private int reach(int sr, int sc) {
        int[][] dist = new int[R][C];
        for (int[] row : dist) Arrays.fill(row, -1);
        dist[sr][sc] = 0;
        ArrayDeque<int[]> q = new ArrayDeque<>();
        q.add(new int[] { sr, sc });
        int[][] moves = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            int r = cur[0], c = cur[1];
            if (grid[r].charAt(c) == 'E') return dist[r][c];
            for (int[] m : moves) {
                int nr = r + m[0], nc = c + m[1];
                if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr].charAt(nc) != 'T' && dist[nr][nc] == -1) {
                    dist[nr][nc] = dist[r][c] + 1;
                    q.add(new int[] { nr, nc });
                }
            }
        }
        return -1;
    }

    public int solve(String[] grid) {
        this.grid = grid;
        R = grid.length;
        C = grid[0].length();
        int you = -1, battles = 0;
        for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) if (grid[i].charAt(j) == 'S') you = reach(i, j);
        for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) {
            char ch = grid[i].charAt(j);
            if (ch >= '1' && ch <= '9') {
                int them = reach(i, j);
                if (them != -1 && them <= you) battles += ch - '0';
            }
        }
        return battles;
    }
}
