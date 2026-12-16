import java.util.*;

class Solution {
    public int solve(int[][] grid) {
        int n = grid.length;
        int[][] label = new int[n][n];
        List<Integer> size = new ArrayList<>();
        size.add(0);
        int[][] dirs = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (grid[r][c] == 0 || label[r][c] > 0) continue;
                int id = size.size();
                label[r][c] = id;
                Deque<int[]> stack = new ArrayDeque<>();
                stack.push(new int[]{r, c});
                int count = 0;
                while (!stack.isEmpty()) {
                    int[] cell = stack.pop();
                    count++;
                    for (int[] d : dirs) {
                        int ny = cell[0] + d[0], nx = cell[1] + d[1];
                        if (ny < 0 || ny >= n || nx < 0 || nx >= n || grid[ny][nx] != 1 || label[ny][nx] > 0) continue;
                        label[ny][nx] = id;
                        stack.push(new int[]{ny, nx});
                    }
                }
                size.add(count);
            }
        }
        int best = Collections.max(size);
        for (int r = 0; r < n; r++) {
            for (int c = 0; c < n; c++) {
                if (grid[r][c] == 1) continue;
                Set<Integer> ids = new HashSet<>();
                for (int[] d : dirs) {
                    int y = r + d[0], x = c + d[1];
                    if (y >= 0 && y < n && x >= 0 && x < n && label[y][x] > 0) ids.add(label[y][x]);
                }
                int total = 1;
                for (int id : ids) total += size.get(id);
                best = Math.max(best, total);
            }
        }
        return best;
    }
}
