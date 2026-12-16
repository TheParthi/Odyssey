import java.util.*;

class Solution {
    public int solve(String[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int best = -1;
        for (int fr = 0; fr < rows; fr++) {
            for (int fc = 0; fc < cols; fc++) {
                if (!grid[fr][fc].equals("#")) continue;
                int[][] dist = new int[rows][cols];
                for (int[] row : dist) Arrays.fill(row, -1);
                dist[fr][fc] = 0;
                List<int[]> queue = new ArrayList<>();
                queue.add(new int[] { fr, fc });
                int head = 0, r = fr, c = fc;
                while (head < queue.size()) {
                    r = queue.get(head)[0];
                    c = queue.get(head)[1];
                    head++;
                    if (grid[r][c].equals("*")) break;
                    for (int[] d : dirs) {
                        int nr = r + d[0], nc = c + d[1];
                        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
                        if (grid[nr][nc].equals("X") || dist[nr][nc] != -1) continue;
                        dist[nr][nc] = dist[r][c] + 1;
                        queue.add(new int[] { nr, nc });
                    }
                }
                if (grid[r][c].equals("*") && (best == -1 || dist[r][c] < best)) best = dist[r][c];
            }
        }
        return best;
    }
}
