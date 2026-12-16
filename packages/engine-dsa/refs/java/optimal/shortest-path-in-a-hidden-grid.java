import java.util.*;

class Solution {
    public int solve(String[][] grid) {
        int rows = grid.length;
        int sr = -1, sc = -1;
        for (int r = 0; r < rows && sr < 0; r++) for (int c = 0; c < grid[r].length; c++) if (grid[r][c].equals("S")) { sr = r; sc = c; break; }
        int[][] dist = new int[rows][];
        for (int r = 0; r < rows; r++) { dist[r] = new int[grid[r].length]; Arrays.fill(dist[r], -1); }
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        Deque<int[]> q = new ArrayDeque<>();
        dist[sr][sc] = 0;
        q.add(new int[] { sr, sc });
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            int r = cur[0], c = cur[1];
            if (grid[r][c].equals("T")) return dist[r][c];
            for (int[] d : dirs) {
                int nr = r + d[0], nc = c + d[1];
                if (nr < 0 || nr >= rows || nc < 0 || nc >= grid[nr].length) continue;
                if (grid[nr][nc].equals("#") || dist[nr][nc] != -1) continue;
                dist[nr][nc] = dist[r][c] + 1;
                q.add(new int[] { nr, nc });
            }
        }
        return -1;
    }
}
