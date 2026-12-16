import java.util.*;

class Solution {
    public boolean solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        for (int s = 0; s < n; s++) {
            boolean[] seen = new boolean[n];
            ArrayDeque<Integer> stack = new ArrayDeque<>(adj.get(s));
            while (!stack.isEmpty()) {
                int u = stack.pollLast();
                if (u == s) return true;
                if (seen[u]) continue;
                seen[u] = true;
                stack.addAll(adj.get(u));
            }
        }
        return false;
    }
}
