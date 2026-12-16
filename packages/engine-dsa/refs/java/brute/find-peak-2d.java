import java.util.*;

class Solution {
    private int at(int[][] mat, int r, int c) {
        return r < 0 || r >= mat.length || c < 0 || c >= mat[0].length ? -1 : mat[r][c];
    }

    public int[] solve(int[][] mat) {
        for (int r = 0; r < mat.length; r++)
            for (int c = 0; c < mat[0].length; c++) {
                int v = mat[r][c];
                if (v > at(mat, r - 1, c) && v > at(mat, r + 1, c) && v > at(mat, r, c - 1) && v > at(mat, r, c + 1))
                    return new int[] { r, c };
            }
        return new int[] { -1, -1 };
    }
}
