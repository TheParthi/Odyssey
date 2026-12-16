import java.util.*;

class Solution {
    public int[] solve(int[][] queries) {
        int[] out = new int[queries.length];
        for (int q = 0; q < queries.length; q++) {
            int l = queries[q][0], r = queries[q][1], count = 0;
            for (int x = Math.max(l, 2); x <= r; x++) {
                boolean prime = true;
                for (int d = 2; (long) d * d <= x; d++) {
                    if (x % d == 0) {
                        prime = false;
                        break;
                    }
                }
                if (prime) count++;
            }
            out[q] = count;
        }
        return out;
    }
}
