import java.util.*;

class Solution {
    int[] parent;

    int root(int x) {
        while (parent[x] != x) x = parent[x];
        return x;
    }

    public int[] solve(int n, Op[] ops) {
        parent = new int[n + 1];
        int[] size = new int[n + 1];
        long[] bonus = new long[n + 1];
        for (int i = 0; i <= n; i++) { parent[i] = i; size[i] = 1; }
        List<Integer> out = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("join")) {
                int a = root(o.a1), b = root(o.a2);
                if (a == b) continue;
                if (size[a] > size[b]) { int t = a; a = b; b = t; }
                parent[a] = b;
                size[b] += size[a];
                bonus[a] -= bonus[b];
            } else if (o.op.equals("add")) {
                bonus[root(o.a1)] += o.a2;
            } else {
                int x = o.a1;
                long total = bonus[x];
                while (parent[x] != x) { x = parent[x]; total += bonus[x]; }
                out.add((int) total);
            }
        }
        int[] r = new int[out.size()];
        for (int i = 0; i < r.length; i++) r[i] = out.get(i);
        return r;
    }
}
