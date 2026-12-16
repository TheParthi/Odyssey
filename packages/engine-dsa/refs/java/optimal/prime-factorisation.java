import java.util.*;

class Solution {
    public int[][] solve(int[] queries) {
        int max = 0;
        for (int q : queries) max = Math.max(max, q);
        int[] spf = new int[max + 1];
        for (int p = 2; p <= max; p++) {
            if (spf[p] != 0) continue;
            for (int m = p; m <= max; m += p) if (spf[m] == 0) spf[m] = p;
        }
        int[][] out = new int[queries.length][];
        for (int i = 0; i < queries.length; i++) {
            List<Integer> f = new ArrayList<>();
            int x = queries[i];
            while (x > 1) {
                f.add(spf[x]);
                x /= spf[x];
            }
            out[i] = new int[f.size()];
            for (int j = 0; j < f.size(); j++) out[i][j] = f.get(j);
        }
        return out;
    }
}
