import java.util.*;

class Solution {
    public int solve(int[][] edges) {
        int n = edges.length;
        List<List<Integer>> kids = new ArrayList<>();
        for (int i = 0; i < n; i++) kids.add(new ArrayList<>());
        for (int i = 1; i < n; i++) kids.get(edges[i][0]).add(i);
        List<Integer> order = new ArrayList<>();
        order.add(0);
        for (int h = 0; h < order.size(); h++) order.addAll(kids.get(order.get(h)));
        int[] free = new int[n], best = new int[n];
        for (int k = n - 1; k >= 0; k--) {
            int x = order.get(k);
            for (int c : kids.get(x)) free[x] += best[c];
            best[x] = free[x];
            for (int c : kids.get(x)) best[x] = Math.max(best[x], free[x] - best[c] + free[c] + edges[c][1]);
        }
        return best[0];
    }
}
