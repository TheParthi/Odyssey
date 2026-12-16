import java.util.*;

class Solution {
    public int solve(String[] grid) {
        int R = grid.length, C = grid[0].length();
        int[][] dist = new int[R][C];
        for (int[] row : dist) Arrays.fill(row, -1);
        ArrayDeque<int[]> q = new ArrayDeque<>();
        for (int i = 0; i < R; i++) for (int j = 0; j < C; j++)
            if (grid[i].charAt(j) == 'E') { dist[i][j] = 0; q.add(new int[] { i, j }); }
        int[][] moves = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            for (int[] mv : moves) {
                int nr = cur[0] + mv[0], nc = cur[1] + mv[1];
                if (nr >= 0 && nr < R && nc >= 0 && nc < C && grid[nr].charAt(nc) != 'T' && dist[nr][nc] == -1) {
                    dist[nr][nc] = dist[cur[0]][cur[1]] + 1;
                    q.add(new int[] { nr, nc });
                }
            }
        }
        int you = -1;
        for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) if (grid[i].charAt(j) == 'S') you = dist[i][j];
        int battles = 0;
        for (int i = 0; i < R; i++) for (int j = 0; j < C; j++) {
            char ch = grid[i].charAt(j);
            if (ch >= '1' && ch <= '9' && dist[i][j] != -1 && dist[i][j] <= you) battles += ch - '0';
        }
        return battles;
    }
}
