import java.util.*;

class Solution {
    public boolean solve(int[][] maze, int[] start, int[] destination) {
        int rows = maze.length, cols = maze[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        boolean[][] seen = new boolean[rows][cols];
        Deque<int[]> q = new ArrayDeque<>();
        q.add(new int[] { start[0], start[1] });
        seen[start[0]][start[1]] = true;
        while (!q.isEmpty()) {
            int[] cur = q.poll();
            if (cur[0] == destination[0] && cur[1] == destination[1]) return true;
            for (int[] d : dirs) {
                int r = cur[0], c = cur[1];
                while (r + d[0] >= 0 && r + d[0] < rows && c + d[1] >= 0 && c + d[1] < cols && maze[r + d[0]][c + d[1]] == 0) { r += d[0]; c += d[1]; }
                if (!seen[r][c]) { seen[r][c] = true; q.add(new int[] { r, c }); }
            }
        }
        return false;
    }
}
