import java.util.*;

class Solution {
    public int solve(int[][] forest) {
        int rows = forest.length, cols = forest[0].length;
        if (forest[0][0] == 0) return -1;
        List<int[]> trees = new ArrayList<>();
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++)
                if (forest[r][c] > 1) trees.add(new int[] {forest[r][c], r, c});
        trees.sort((a, b) -> a[0] - b[0]);
        int far = rows * cols;
        int sr = 0, sc = 0, total = 0;
        for (int[] tree : trees) {
            int tr = tree[1], tc = tree[2];
            int[][] dist = new int[rows][cols];
            for (int[] row : dist) Arrays.fill(row, far);
            dist[sr][sc] = 0;
            boolean changed = true;
            while (changed) {
                changed = false;
                for (int r = 0; r < rows; r++) {
                    for (int c = 0; c < cols; c++) {
                        if (forest[r][c] == 0) continue;
                        int near = Math.min(Math.min(r > 0 ? dist[r - 1][c] : far, r + 1 < rows ? dist[r + 1][c] : far),
                                Math.min(c > 0 ? dist[r][c - 1] : far, c + 1 < cols ? dist[r][c + 1] : far)) + 1;
                        if (near < dist[r][c]) {
                            dist[r][c] = near;
                            changed = true;
                        }
                    }
                }
            }
            if (dist[tr][tc] == far) return -1;
            total += dist[tr][tc];
            sr = tr;
            sc = tc;
        }
        return total;
    }
}
