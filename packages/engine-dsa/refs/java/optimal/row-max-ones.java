import java.util.*;

class Solution {
    public int solve(int[][] mat) {
        int bestRow = -1, j = mat[0].length - 1;
        for (int i = 0; i < mat.length; i++) {
            while (j >= 0 && mat[i][j] == 1) { j--; bestRow = i; }
        }
        return bestRow;
    }
}
