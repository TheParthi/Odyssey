import java.util.*;

class Solution {
    public int solve(int[] a, int[] p) {
        int n = a.length;
        boolean[] leaf = new boolean[n];
        Arrays.fill(leaf, true);
        for (int i = 1; i < n; i++) leaf[p[i - 1]] = false;
        int x = 0;
        while (true) {
            int t = x + 1;
            long[] need = new long[n];
            boolean ok = true;
            for (int u = 1; u < n; u++) {
                int q = p[u - 1];
                need[u] = q == 0 ? t : need[q] + Math.max(0, need[q] - a[q]);
                if (leaf[u] && a[u] < need[u]) ok = false;
            }
            if (!ok) break;
            x = t;
        }
        return a[0] + x;
    }
}
