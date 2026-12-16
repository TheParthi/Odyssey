import java.util.*;

class Solution {
    public int[] solve(int[][] queries) {
        int max = 0;
        for (int[] q : queries) max = Math.max(max, q[1]);
        boolean[] composite = new boolean[max + 1];
        int[] prefix = new int[max + 1];
        for (int p = 2; p <= max; p++) {
            if (!composite[p]) {
                for (long m = (long) p * p; m <= max; m += p) composite[(int) m] = true;
            }
            prefix[p] = prefix[p - 1] + (composite[p] ? 0 : 1);
        }
        int[] out = new int[queries.length];
        for (int i = 0; i < queries.length; i++) out[i] = prefix[queries[i][1]] - prefix[queries[i][0] - 1];
        return out;
    }
}
