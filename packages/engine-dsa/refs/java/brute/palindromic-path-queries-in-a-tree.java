import java.util.*;

class Solution {
    public boolean[] solve(int n, Edge[] edges, String s, Query[] queries) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (Edge e : edges) {
            adj.get(e.u).add(e.v);
            adj.get(e.v).add(e.u);
        }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        int[] depth = new int[n];
        List<Integer> order = new ArrayList<>();
        order.add(0);
        for (int i = 0; i < order.size(); i++) {
            int x = order.get(i);
            for (int next : adj.get(x)) {
                if (next == parent[x]) continue;
                parent[next] = x;
                depth[next] = depth[x] + 1;
                order.add(next);
            }
        }
        char[] letters = s.toCharArray();
        List<Boolean> answers = new ArrayList<>();
        for (Query q : queries) {
            if (q.kind.equals("update")) {
                letters[q.u] = q.c.charAt(0);
                continue;
            }
            int x = q.u, y = q.v;
            List<Character> path = new ArrayList<>();
            while (x != y) {
                if (depth[x] >= depth[y]) {
                    path.add(letters[x]);
                    x = parent[x];
                } else {
                    path.add(letters[y]);
                    y = parent[y];
                }
            }
            path.add(letters[x]);
            Set<Character> odd = new HashSet<>();
            for (char ch : path) {
                if (!odd.remove(ch)) odd.add(ch);
            }
            answers.add(odd.size() <= 1);
        }
        boolean[] out = new boolean[answers.size()];
        for (int i = 0; i < out.length; i++) out[i] = answers.get(i);
        return out;
    }
}
