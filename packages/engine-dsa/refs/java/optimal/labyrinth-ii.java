import java.util.*;

class Solution {
    public int solve(String[] grid, int r, int c, int maxLeft, int maxRight) {
        int rows = grid.length, cols = grid[0].length();
        int unreached = rows * cols;
        int[][] lefts = new int[rows][cols];
        for (int[] row : lefts) Arrays.fill(row, unreached);
        lefts[r][c] = 0;
        int[][] moves = {{-1, 0, 0}, {1, 0, 0}, {0, 1, 0}, {0, -1, 1}};
        ArrayDeque<int[]> dq = new ArrayDeque<>();
        dq.add(new int[] {r, c});
        while (!dq.isEmpty()) {
            int[] cur = dq.pollFirst();
            int y = cur[0], x = cur[1];
            for (int[] mv : moves) {
                int ny = y + mv[0], nx = x + mv[1], cost = mv[2];
                if (ny < 0 || nx < 0 || ny >= rows || nx >= cols || grid[ny].charAt(nx) == '*') continue;
                if (lefts[y][x] + cost < lefts[ny][nx]) {
                    lefts[ny][nx] = lefts[y][x] + cost;
                    if (cost == 0) dq.addFirst(new int[] {ny, nx}); else dq.addLast(new int[] {ny, nx});
                }
            }
        }
        int count = 0;
        for (int y = 0; y < rows; y++)
            for (int x = 0; x < cols; x++) {
                int used = lefts[y][x];
                if (used < unreached && used <= maxLeft && (long) used + x - c <= maxRight) count++;
            }
        return count;
    }
}
