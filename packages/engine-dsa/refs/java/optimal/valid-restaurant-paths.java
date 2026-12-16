import java.util.*;

class Solution {
    public int solve(int m, int[] a, int[][] edges) {
        int n = a.length;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int count = 0;
        ArrayDeque<int[]> stack = new ArrayDeque<>();
        stack.push(new int[] {0, -1, a[0]});
        while (!stack.isEmpty()) {
            int[] t = stack.pop();
            int u = t[0], from = t[1], run = t[2];
            if (run > m) continue;
            if (u != 0 && adj.get(u).size() == 1) count++;
            for (int v : adj.get(u)) if (v != from) stack.push(new int[] {v, u, a[v] == 1 ? run + 1 : 0});
        }
        return count;
    }
}
