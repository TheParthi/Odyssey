import java.util.*;

class Solution {
    public int[][] solve(int[][] heights) {
        int rows = heights.length, cols = heights[0].length;
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        boolean[][][] reach = new boolean[2][][];
        for (int ocean = 0; ocean < 2; ocean++) {
            boolean[][] seen = new boolean[rows][cols];
            int[] q = new int[rows * cols];
            int head = 0, tail = 0;
            for (int r = 0; r < rows; r++)
                for (int c = 0; c < cols; c++)
                    if (ocean == 0 ? (r == 0 || c == 0) : (r == rows - 1 || c == cols - 1)) {
                        seen[r][c] = true;
                        q[tail++] = r * cols + c;
                    }
            while (head < tail) {
                int r = q[head] / cols, c = q[head] % cols;
                head++;
                for (int[] d : dirs) {
                    int nr = r + d[0], nc = c + d[1];
                    if (nr >= 0 && nc >= 0 && nr < rows && nc < cols && !seen[nr][nc] && heights[nr][nc] >= heights[r][c]) {
                        seen[nr][nc] = true;
                        q[tail++] = nr * cols + nc;
                    }
                }
            }
            reach[ocean] = seen;
        }
        List<int[]> both = new ArrayList<>();
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++)
                if (reach[0][r][c] && reach[1][r][c]) both.add(new int[] { r, c });
        return both.toArray(new int[0][]);
    }
}
