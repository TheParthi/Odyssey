import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        if (edges.length < n - 1) return -1;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int parts = 0;
        for (int s = 0; s < n; s++) {
            boolean[] seen = new boolean[n];
            seen[s] = true;
            ArrayDeque<Integer> queue = new ArrayDeque<>();
            queue.add(s);
            boolean smallest = true;
            while (!queue.isEmpty()) {
                int u = queue.poll();
                if (u < s) smallest = false;
                for (int v : adj.get(u)) {
                    if (!seen[v]) {
                        seen[v] = true;
                        queue.add(v);
                    }
                }
            }
            if (smallest) parts++;
        }
        return parts - 1;
    }
}
