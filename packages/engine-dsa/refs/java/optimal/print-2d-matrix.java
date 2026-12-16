import java.util.*;

class Solution {
    public String solve(int[][] matrix) {
        StringBuilder sb = new StringBuilder();
        for (int r = 0; r < matrix.length; r++) {
            if (r > 0) sb.append('\n');
            for (int c = 0; c < matrix[r].length; c++) {
                if (c > 0) sb.append(' ');
                sb.append(matrix[r][c]);
            }
        }
        return sb.toString();
    }
}
