import java.util.*;

class Solution {
    private List<List<int[]>> adj;
    private boolean[] seen;
    private List<Integer> tolls = new ArrayList<>();
    private long best = -1;
    private int n, discounts;

    public int solve(int n, int[][] highways, int discounts) {
        this.n = n;
        this.discounts = discounts;
        adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] h : highways) {
            adj.get(h[0]).add(new int[]{h[1], h[2]});
            adj.get(h[1]).add(new int[]{h[0], h[2]});
        }
        seen = new boolean[n];
        walk(0);
        return (int) best;
    }

    private void walk(int city) {
        if (city == n - 1) {
            List<Integer> s = new ArrayList<>(tolls);
            s.sort(Collections.reverseOrder());
            long cost = 0;
            for (int i = 0; i < s.size(); i++) cost += i < discounts ? s.get(i) / 2 : s.get(i);
            if (best == -1 || cost < best) best = cost;
            return;
        }
        seen[city] = true;
        for (int[] e : adj.get(city)) {
            if (!seen[e[0]]) {
                tolls.add(e[1]);
                walk(e[0]);
                tolls.remove(tolls.size() - 1);
            }
        }
        seen[city] = false;
    }
}
