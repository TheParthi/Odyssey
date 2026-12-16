import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        long count = 0;
        for (long mask = 0; mask < (1L << n); mask++) {
            boolean ok = true;
            for (int[] e : edges) {
                if (((mask >> e[0]) & 1) == 1 && ((mask >> e[1]) & 1) == 1) { ok = false; break; }
            }
            if (ok) count++;
        }
        return (int) (count % 1000000007L);
    }
}
