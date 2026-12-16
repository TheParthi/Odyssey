import java.util.*;

class Solution {
    public boolean solve(int n, int m, int[][] edges) {
        long total = 1;
        for (int i = 0; i < n; i++) total *= m;
        int[] color = new int[n];
        for (long code = 0; code < total; code++) {
            long c = code;
            for (int v = 0; v < n; v++) {
                color[v] = (int) (c % m);
                c /= m;
            }
            boolean ok = true;
            for (int[] e : edges) if (color[e[0]] == color[e[1]]) { ok = false; break; }
            if (ok) return true;
        }
        return false;
    }
}
