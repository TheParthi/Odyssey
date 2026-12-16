import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int cap = Math.min(grid[0][0], grid[rows - 1][cols - 1]);
        TreeSet<Integer> set = new TreeSet<>();
        for (int[] row : grid) for (int v : row) if (v <= cap) set.add(v);
        for (int t : set.descendingSet()) {
            boolean[][] seen = new boolean[rows][cols];
            seen[0][0] = true;
            ArrayDeque<int[]> queue = new ArrayDeque<>();
            queue.add(new int[] { 0, 0 });
            while (!queue.isEmpty()) {
                int[] cur = queue.poll();
                for (int[] d : dirs) {
                    int nr = cur[0] + d[0], nc = cur[1] + d[1];
                    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && !seen[nr][nc] && grid[nr][nc] >= t) {
                        seen[nr][nc] = true;
                        queue.add(new int[] { nr, nc });
                    }
                }
            }
            if (seen[rows - 1][cols - 1]) return t;
        }
        return -1;
    }
}
