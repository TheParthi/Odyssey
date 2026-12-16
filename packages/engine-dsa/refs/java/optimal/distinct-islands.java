import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int rows = grid.length, cols = grid[0].length;
        boolean[][] seen = new boolean[rows][cols];
        Set<String> shapes = new HashSet<>();
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int r = 0; r < rows; r++) {
            for (int c = 0; c < cols; c++) {
                if (grid[r][c] != 1 || seen[r][c]) continue;
                seen[r][c] = true;
                List<int[]> queue = new ArrayList<>();
                queue.add(new int[]{r, c});
                StringBuilder cells = new StringBuilder();
                for (int i = 0; i < queue.size(); i++) {
                    int y = queue.get(i)[0], x = queue.get(i)[1];
                    cells.append(y - r).append(',').append(x - c).append(' ');
                    for (int[] d : dirs) {
                        int ny = y + d[0], nx = x + d[1];
                        if (ny >= 0 && ny < rows && nx >= 0 && nx < cols && grid[ny][nx] == 1 && !seen[ny][nx]) {
                            seen[ny][nx] = true;
                            queue.add(new int[]{ny, nx});
                        }
                    }
                }
                shapes.add(cells.toString());
            }
        }
        return shapes.size();
    }
}
