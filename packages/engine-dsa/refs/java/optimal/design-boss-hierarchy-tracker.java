import java.util.*;

class Solution {
    public int[] solve(int n, Op[] ops) {
        int[] parent = new int[n + 1];
        int[] dist = new int[n + 1];
        for (int i = 0; i <= n; i++) parent[i] = i;
        List<Integer> out = new ArrayList<>();
        int[] path = new int[n + 1];
        for (Op o : ops) {
            if (o.op.equals("join")) {
                parent[o.a1] = o.a2;
                dist[o.a1] = 1;
            } else {
                int x = o.a1, len = 0;
                while (parent[x] != x) { path[len++] = x; x = parent[x]; }
                int top = x;
                for (int i = len - 1; i >= 0; i--) {
                    int v = path[i], p = parent[v];
                    if (p != top) dist[v] += dist[p];
                    parent[v] = top;
                }
                out.add(dist[o.a1]);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
