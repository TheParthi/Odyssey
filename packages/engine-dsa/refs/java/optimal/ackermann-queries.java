import java.util.*;

class Solution {
    public int[] solve(int[][] queries) {
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) {
            int m = queries[i][0], n = queries[i][1];
            long value = n + 1;
            if (m == 1) value = n + 2;
            else if (m == 2) value = 2L * n + 3;
            else if (m == 3) value = (1L << (n + 3)) - 3;
            out[i] = (int) value;
        }
        return out;
    }
}
