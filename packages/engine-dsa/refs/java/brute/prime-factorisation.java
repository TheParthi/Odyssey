import java.util.*;

class Solution {
    public int[][] solve(int[] queries) {
        int[][] out = new int[queries.length][];
        for (int q = 0; q < queries.length; q++) {
            List<Integer> f = new ArrayList<>();
            int x = queries[q];
            for (int d = 2; (long) d * d <= x; d++) {
                while (x % d == 0) {
                    f.add(d);
                    x /= d;
                }
            }
            if (x > 1) f.add(x);
            out[q] = new int[f.size()];
            for (int i = 0; i < f.size(); i++) out[q][i] = f.get(i);
        }
        return out;
    }
}
