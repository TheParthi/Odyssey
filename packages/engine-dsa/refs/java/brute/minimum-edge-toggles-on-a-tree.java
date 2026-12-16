import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges, String start, String target) {
        int m = edges.length;
        List<Integer> best = null;
        for (int mask = 0; mask < (1 << m); mask++) {
            int[] flip = new int[n];
            List<Integer> picked = new ArrayList<>();
            for (int e = 0; e < m; e++) {
                if (((mask >> e) & 1) == 1) {
                    flip[edges[e][0]] ^= 1;
                    flip[edges[e][1]] ^= 1;
                    picked.add(e);
                }
            }
            boolean ok = true;
            for (int v = 0; v < n; v++) {
                if (((start.charAt(v) - '0') ^ flip[v]) != target.charAt(v) - '0') {
                    ok = false;
                    break;
                }
            }
            if (ok && (best == null || picked.size() < best.size())) best = picked;
        }
        if (best == null) return new int[] {-1};
        int[] out = new int[best.size()];
        for (int i = 0; i < out.length; i++) out[i] = best.get(i);
        return out;
    }
}
