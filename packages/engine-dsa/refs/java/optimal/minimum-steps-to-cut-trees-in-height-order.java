import java.util.*;

class Solution {
    public int solve(int[][] forest) {
        int rows = forest.length, cols = forest[0].length;
        if (forest[0][0] == 0) return -1;
        List<int[]> trees = new ArrayList<>();
        for (int r = 0; r < rows; r++)
            for (int c = 0; c < cols; c++)
                if (forest[r][c] > 1) trees.add(new int[] { forest[r][c], r, c });
        trees.sort((a, b) -> Integer.compare(a[0], b[0]));
        int[][] moves = { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } };
        int sr = 0, sc = 0, total = 0;
        for (int[] t : trees) {
            int tr = t[1], tc = t[2];
            boolean[][] seen = new boolean[rows][cols];
            seen[sr][sc] = true;
            List<int[]> queue = new ArrayList<>();
            queue.add(new int[] { sr, sc });
            int steps = 0;
            boolean found = sr == tr && sc == tc;
            while (!found && !queue.isEmpty()) {
                List<int[]> next = new ArrayList<>();
                for (int[] p : queue) {
                    for (int[] m : moves) {
                        int nr = p[0] + m[0], nc = p[1] + m[1];
                        if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || seen[nr][nc] || forest[nr][nc] == 0) continue;
                        seen[nr][nc] = true;
                        next.add(new int[] { nr, nc });
                    }
                }
                queue = next;
                steps++;
                found = seen[tr][tc];
            }
            if (!found) return -1;
            total += steps;
            sr = tr;
            sc = tc;
        }
        return total;
    }
}
