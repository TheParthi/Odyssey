import java.util.*;

class Solution {
    int n; boolean[] used; int[] perm; int len = 0; List<int[]> result = new ArrayList<>();
    void build() {
        if (len == n) {
            boolean ok = true;
            for (int k = 1; k < n; k++) if ((perm[k] + perm[k - 1]) % 2 != 1) ok = false;
            if (ok) result.add(perm.clone());
            return;
        }
        for (int v = 1; v <= n; v++) {
            if (!used[v]) { used[v] = true; perm[len++] = v; build(); len--; used[v] = false; }
        }
    }
    public int[][] solve(int n) { this.n = n; used = new boolean[n + 1]; perm = new int[n]; build(); return result.toArray(new int[0][]); }
}
