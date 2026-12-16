import java.util.*;

class Solution {
    private static final int[][] WAYS = {{1, 0, 0, 1}, {1, 0, 0, -1}, {-1, 0, 0, 1}, {-1, 0, 0, -1},
        {0, 1, 1, 0}, {0, 1, -1, 0}, {0, -1, 1, 0}, {0, -1, -1, 0}};

    private String key(List<int[]> cells, int[] w) {
        List<int[]> pts = new ArrayList<>();
        for (int[] p : cells) pts.add(new int[]{w[0] * p[0] + w[1] * p[1], w[2] * p[0] + w[3] * p[1]});
        pts.sort((p, q) -> p[0] != q[0] ? Integer.compare(p[0], q[0]) : Integer.compare(p[1], q[1]));
        StringBuilder sb = new StringBuilder();
        for (int[] p : pts) sb.append(p[0] - pts.get(0)[0]).append(':').append(p[1] - pts.get(0)[1]).append(' ');
        return sb.toString();
    }

    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        boolean[][] seen = new boolean[rows][cols];
        List<String> kept = new ArrayList<>();
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] == 0 || seen[r][c]) continue;
                seen[r][c] = true;
                Deque<int[]> stack = new ArrayDeque<>();
                stack.push(new int[]{r, c});
                List<int[]> cells = new ArrayList<>();
                while (!stack.isEmpty()) {
                    int[] cell = stack.pop();
                    cells.add(cell);
                    for (int[] d : dirs) {
                        int y = cell[0] + d[0], x = cell[1] + d[1];
                        if (y >= 0 && y < rows && x >= 0 && x < cols && grid[y][x] == 1 && !seen[y][x]) {
                            seen[y][x] = true;
                            stack.push(new int[]{y, x});
                        }
                    }
                }
                String own = key(cells, WAYS[0]);
                boolean same = false;
                for (String base : kept)
                    for (int[] w : WAYS)
                        if (key(cells, w).equals(base)) same = true;
                if (!same) kept.add(own);
            }
        return kept.size();
    }
}
