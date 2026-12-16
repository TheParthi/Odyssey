import java.util.*;

class Solution {
    static final int[][] WAYS = { { 1, 0, 0, 1 }, { 1, 0, 0, -1 }, { -1, 0, 0, 1 }, { -1, 0, 0, -1 },
            { 0, 1, 1, 0 }, { 0, 1, -1, 0 }, { 0, -1, 1, 0 }, { 0, -1, -1, 0 } };

    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        boolean[][] seen = new boolean[rows][cols];
        int[][] dirs = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        Set<String> shapes = new HashSet<>();
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 0 || seen[r][c]) continue;
                seen[r][c] = true;
                ArrayDeque<int[]> stack = new ArrayDeque<>();
                stack.push(new int[] { r, c });
                List<int[]> cells = new ArrayList<>();
                while (!stack.isEmpty()) {
                    int[] cell = stack.pop();
                    cells.add(cell);
                    for (int[] d : dirs) {
                        int y = cell[0] + d[0], x = cell[1] + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] == 1 && !seen[y][x]) {
                            seen[y][x] = true;
                            stack.push(new int[] { y, x });
                        }
                    }
                }
                String best = null;
                for (int[] w : WAYS) {
                    int[][] pts = new int[cells.size()][];
                    for (int i = 0; i < pts.length; i++) {
                        int[] p = cells.get(i);
                        pts[i] = new int[] { w[0] * p[0] + w[1] * p[1], w[2] * p[0] + w[3] * p[1] };
                    }
                    Arrays.sort(pts, (p, q) -> p[0] != q[0] ? Integer.compare(p[0], q[0]) : Integer.compare(p[1], q[1]));
                    StringBuilder sb = new StringBuilder();
                    for (int[] p : pts) sb.append(p[0] - pts[0][0]).append(':').append(p[1] - pts[0][1]).append(' ');
                    String key = sb.toString();
                    if (best == null || key.compareTo(best) < 0) best = key;
                }
                shapes.add(best);
            }
        }
        return shapes.size();
    }
}
