import java.util.*;

class Solution {
    private int ack(int m, int n) {
        if (m == 0) return n + 1;
        if (n == 0) return ack(m - 1, 1);
        return ack(m - 1, ack(m, n - 1));
    }

    public int[] solve(int[][] queries) {
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) out[i] = ack(queries[i][0], queries[i][1]);
        return out;
    }
}
