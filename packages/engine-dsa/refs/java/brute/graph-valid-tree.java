import java.util.*;

class Solution {
    public boolean solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            int u = e[0], v = e[1];
            boolean[] seen = new boolean[n];
            ArrayDeque<Integer> queue = new ArrayDeque<>();
            seen[u] = true;
            queue.add(u);
            while (!queue.isEmpty()) {
                int x = queue.poll();
                for (int y : adj.get(x)) if (!seen[y]) { seen[y] = true; queue.add(y); }
            }
            if (seen[v]) return false;
            adj.get(u).add(v);
            adj.get(v).add(u);
        }
        if (n == 0) return true;
        boolean[] seen = new boolean[n];
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        seen[0] = true;
        queue.add(0);
        int count = 1;
        while (!queue.isEmpty()) {
            int x = queue.poll();
            for (int y : adj.get(x)) if (!seen[y]) { seen[y] = true; count++; queue.add(y); }
        }
        return count == n;
    }
}
