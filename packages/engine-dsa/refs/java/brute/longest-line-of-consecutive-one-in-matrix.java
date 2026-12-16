import java.util.*;

class Solution {
    public int solve(int[][] mat) {
        int m = mat.length, n = mat[0].length;
        int[][] dirs = {{0, 1}, {1, 0}, {1, 1}, {1, -1}};
        int best = 0;
        for (int r = 0; r < m; r++)
            for (int c = 0; c < n; c++)
                for (int[] d : dirs) {
                    int len = 0;
                    while (r + len * d[0] < m && c + len * d[1] >= 0 && c + len * d[1] < n && mat[r + len * d[0]][c + len * d[1]] == 1) len++;
                    best = Math.max(best, len);
                }
        return best;
    }
}
