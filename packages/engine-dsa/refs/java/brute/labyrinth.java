import java.util.*;

class Solution {
    public String solve(String[] grid) {
        int rows = grid.length, cols = grid[0].length();
        int[][] moves = {{1, 0}, {0, -1}, {0, 1}, {-1, 0}};
        char[] letters = {'D', 'L', 'R', 'U'};
        int sr = 0, sc = 0;
        for (int r = 0; r < rows; r++) for (int c = 0; c < cols; c++) if (grid[r].charAt(c) == 'A') { sr = r; sc = c; }
        boolean[][] seen = new boolean[rows][cols];
        seen[sr][sc] = true;
        ArrayDeque<Object[]> queue = new ArrayDeque<>();
        queue.add(new Object[]{sr, sc, ""});
        while (!queue.isEmpty()) {
            Object[] cur = queue.poll();
            int r = (Integer) cur[0], c = (Integer) cur[1];
            String path = (String) cur[2];
            if (grid[r].charAt(c) == 'B') return path;
            for (int d = 0; d < 4; d++) {
                int nr = r + moves[d][0], nc = c + moves[d][1];
                if (nr < 0 || nc < 0 || nr >= rows || nc >= cols) continue;
                if (grid[nr].charAt(nc) == '#' || seen[nr][nc]) continue;
                seen[nr][nc] = true;
                queue.add(new Object[]{nr, nc, path + letters[d]});
            }
        }
        return "";
    }
}
