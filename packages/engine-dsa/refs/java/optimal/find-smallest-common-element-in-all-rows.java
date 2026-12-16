import java.util.*;

class Solution {
    public int solve(int[][] mat) {
        Map<Integer, Integer> count = new HashMap<>();
        for (int c = 0; c < mat[0].length; c++) {
            for (int r = 0; r < mat.length; r++) {
                int x = mat[r][c];
                int v = count.merge(x, 1, Integer::sum);
                if (v == mat.length) return x;
            }
        }
        return -1;
    }
}
