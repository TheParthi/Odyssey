import java.util.*;

class Solution {
    public boolean solve(int n, int[][] edges) {
        for (long mask = 0; mask < (1L << n); mask++) {
            boolean ok = true;
            for (int[] e : edges) {
                if (((mask >> e[0]) & 1) == ((mask >> e[1]) & 1)) { ok = false; break; }
            }
            if (ok) return true;
        }
        return false;
    }
}
