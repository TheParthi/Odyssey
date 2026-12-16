import java.util.*;

class Solution {
    public int[] solve(String[] forest, int[][] queries) {
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int[] x = queries[q];
            int count = 0;
            for (int r = x[0]; r <= x[2]; r++)
                for (int c = x[1]; c <= x[3]; c++) if (forest[r - 1].charAt(c - 1) == '*') count++;
            out[q] = count;
        }
        return out;
    }
}
