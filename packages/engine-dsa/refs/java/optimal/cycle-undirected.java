import java.util.*;

class Solution {
    public boolean solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        boolean[] seen = new boolean[n];
        for (int s = 0; s < n; s++) {
            if (seen[s]) continue;
            seen[s] = true;
            ArrayDeque<int[]> queue = new ArrayDeque<>();
            queue.add(new int[]{s, -1});
            while (!queue.isEmpty()) {
                int[] cur = queue.poll();
                int u = cur[0], parent = cur[1];
                for (int v : adj.get(u)) {
                    if (!seen[v]) {
                        seen[v] = true;
                        queue.add(new int[]{v, u});
                    } else if (v != parent) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}
