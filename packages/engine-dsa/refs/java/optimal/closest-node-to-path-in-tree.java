import java.util.*;

class Solution {
    private int[] par, depth;

    private int lca(int a, int b) {
        while (depth[a] > depth[b]) a = par[a];
        while (depth[b] > depth[a]) b = par[b];
        while (a != b) { a = par[a]; b = par[b]; }
        return a;
    }

    public int[] solve(int n, int[][] edges, int[][] queries) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        par = new int[n];
        depth = new int[n];
        Arrays.fill(par, -2);
        par[0] = -1;
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        queue.add(0);
        while (!queue.isEmpty()) {
            int x = queue.poll();
            for (int y : adj.get(x)) if (par[y] == -2) { par[y] = x; depth[y] = depth[x] + 1; queue.add(y); }
        }
        int[] answer = new int[queries.length];
        for (int k = 0; k < queries.length; k++) {
            int c1 = lca(queries[k][0], queries[k][1]), c2 = lca(queries[k][0], queries[k][2]), c3 = lca(queries[k][1], queries[k][2]);
            int best = c1;
            if (depth[c2] > depth[best]) best = c2;
            if (depth[c3] > depth[best]) best = c3;
            answer[k] = best;
        }
        return answer;
    }
}
