import java.util.*;

class Solution {
    private int islandSize(int[][] grid, int sr, int sc) {
        int n = grid.length;
        boolean[][] seen = new boolean[n][n];
        seen[sr][sc] = true;
        int size = 1;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        ArrayDeque<int[]> stack = new ArrayDeque<>();
        stack.push(new int[] { sr, sc });
        while (!stack.isEmpty()) {
            int[] cur = stack.pop();
            for (int[] d : dirs) {
                int y = cur[0] + d[0], x = cur[1] + d[1];
                if (y < 0 || y >= n || x < 0 || x >= n || grid[y][x] != 1 || seen[y][x]) continue;
                seen[y][x] = true;
                size++;
                stack.push(new int[] { y, x });
            }
        }
        return size;
    }

    public int solve(int[][] grid) {
        int n = grid.length;
        int best = 0;
        boolean flipped = false;
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (grid[r][c] == 1) continue;
                flipped = true;
                grid[r][c] = 1;
                best = Math.max(best, islandSize(grid, r, c));
                grid[r][c] = 0;
            }
        }
        return flipped ? best : n * n;
    }
}
