import java.util.*;

class Solution {
    int n, LOG;
    int[][] up;
    int[] depth, tin, tout, fen;

    void add(int i, int d) { for (int k = i + 1; k <= n; k += k & -k) fen[k] ^= d; }
    int maskOf(int x) { int m = 0; for (int k = tin[x] + 1; k > 0; k -= k & -k) m ^= fen[k]; return m; }
    int lca(int a, int b) {
        if (depth[a] < depth[b]) { int t = a; a = b; b = t; }
        for (int j = LOG - 1; j >= 0; j--) if (depth[a] - (1 << j) >= depth[b]) a = up[j][a];
        if (a == b) return a;
        for (int j = LOG - 1; j >= 0; j--) if (up[j][a] != up[j][b]) { a = up[j][a]; b = up[j][b]; }
        return up[0][a];
    }
    static int bit(char ch) { return 1 << (ch - 'a'); }

    public boolean[] solve(int n, Edge[] edges, String s, Query[] queries) {
        this.n = n;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (Edge e : edges) { adj.get(e.u).add(e.v); adj.get(e.v).add(e.u); }
        LOG = Math.max(1, (int) Math.ceil(Math.log(n) / Math.log(2) - 1e-12));
        while ((1 << LOG) < n) LOG++;
        up = new int[LOG][n]; depth = new int[n]; tin = new int[n]; tout = new int[n]; fen = new int[n + 1];
        char[] letters = s.toCharArray();
        // iterative dfs from 0
        int timer = 0;
        int[] stack = new int[n + 1], it = new int[n];
        int sp = 0; stack[sp++] = 0; tin[0] = timer++; up[0][0] = 0;
        while (sp > 0) {
            int x = stack[sp - 1];
            if (it[x] < adj.get(x).size()) {
                int y = adj.get(x).get(it[x]++);
                if (y == up[0][x]) continue;
                depth[y] = depth[x] + 1; up[0][y] = x; tin[y] = timer++; stack[sp++] = y;
            } else { tout[x] = timer; sp--; }
        }
        for (int j = 1; j < LOG; j++) for (int x = 0; x < n; x++) up[j][x] = up[j - 1][up[j - 1][x]];
        for (int x = 0; x < n; x++) { add(tin[x], bit(letters[x])); add(tout[x], bit(letters[x])); }
        List<Boolean> ans = new ArrayList<>();
        for (Query q : queries) {
            if (q.kind.equals("update")) {
                char c = q.c.charAt(0);
                int change = bit(letters[q.u]) ^ bit(c);
                letters[q.u] = c;
                add(tin[q.u], change); add(tout[q.u], change);
                continue;
            }
            int top = lca(q.u, q.v);
            int mask = maskOf(q.u) ^ maskOf(q.v) ^ bit(letters[top]);
            ans.add((mask & (mask - 1)) == 0);
        }
        boolean[] r = new boolean[ans.size()];
        for (int i = 0; i < r.length; i++) r[i] = ans.get(i);
        return r;
    }
}
