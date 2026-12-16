import java.util.*;

class Solution {
    public String solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int k = 0; k < n; k++) {
            List<Integer> l = new ArrayList<>();
            for (int[] e : edges) { if (e[0] == k) l.add(e[1]); else if (e[1] == k) l.add(e[0]); }
            adj.add(l);
        }
        int[] ecc = new int[n];
        int D = 0;
        for (int src = 0; src < n; src++) {
            int[] d = new int[n];
            Arrays.fill(d, -1);
            d[src] = 0;
            int[] queue = new int[n];
            int qt = 0;
            queue[qt++] = src;
            for (int h = 0; h < qt; h++) {
                int x = queue[h];
                for (int y : adj.get(x)) if (d[y] == -1) { d[y] = d[x] + 1; queue[qt++] = y; }
            }
            int mx = -1;
            for (int v : d) mx = Math.max(mx, v);
            ecc[src] = mx;
            D = Math.max(D, mx);
        }
        StringBuilder sb = new StringBuilder();
        for (int e : ecc) sb.append(e == D ? '1' : '0');
        return sb.toString();
    }
}
