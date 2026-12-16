import java.util.*;

class Solution {
    int[][] g;
    int rows, cols;
    int[] owner;
    boolean[] seen;

    boolean augment(int cell) {
        int c = cell % cols;
        int[] nexts = { cell + cols, cell - cols, c + 1 < cols ? cell + 1 : -1, c > 0 ? cell - 1 : -1 };
        for (int next : nexts) {
            if (next < 0 || next >= rows * cols || g[next / cols][next % cols] != 1 || seen[next]) continue;
            seen[next] = true;
            if (owner[next] == -1 || augment(owner[next])) {
                owner[next] = cell;
                return true;
            }
        }
        return false;
    }

    public int solve(int[][] grid) {
        g = grid;
        rows = grid.length;
        cols = grid[0].length;
        owner = new int[rows * cols];
        Arrays.fill(owner, -1);
        int matched = 0;
        for (int cell = 0; cell < rows * cols; cell++) {
            int r = cell / cols, c = cell % cols;
            if (grid[r][c] == 1 && (r + c) % 2 == 0) {
                seen = new boolean[rows * cols];
                if (augment(cell)) matched++;
            }
        }
        return matched;
    }
}
