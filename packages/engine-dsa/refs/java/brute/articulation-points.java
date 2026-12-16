import java.util.*;

class Solution {
    private List<List<Integer>> adj;
    private int n;

    private int pieces(int skip) {
        boolean[] seen = new boolean[n];
        int count = 0;
        for (int s = 0; s < n; s++) {
            if (s == skip || seen[s]) continue;
            count++;
            seen[s] = true;
            ArrayDeque<Integer> stack = new ArrayDeque<>();
            stack.push(s);
            while (!stack.isEmpty()) {
                int u = stack.pop();
                for (int v : adj.get(u)) {
                    if (v == skip || seen[v]) continue;
                    seen[v] = true;
                    stack.push(v);
                }
            }
        }
        return count;
    }

    public int[] solve(int n, int[][] edges) {
        this.n = n;
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int base = pieces(-1);
        List<Integer> points = new ArrayList<>();
        for (int x = 0; x < n; x++) if (pieces(x) > base) points.add(x);
        if (points.isEmpty()) return new int[] { -1 };
        int[] out = new int[points.size()];
        for (int i = 0; i < out.length; i++) out[i] = points.get(i);
        return out;
    }
}
