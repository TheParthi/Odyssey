import java.util.*;

class Solution {
    public int solve(int n, int[][] edges, int k) {
        List<List<int[]>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        TreeSet<Integer> set = new TreeSet<>();
        for (int[] e : edges) { adj.get(e[0]).add(new int[] { e[1], e[2] }); adj.get(e[1]).add(new int[] { e[0], e[2] }); set.add(e[2]); }
        Integer[] costs = set.toArray(new Integer[0]);
        int lo = 0, hi = costs.length - 1, ans = -1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (fits(adj, n, k, costs[mid])) { ans = costs[mid]; hi = mid - 1; } else lo = mid + 1;
        }
        return ans;
    }
    boolean fits(List<List<int[]>> adj, int n, int k, int money) {
        int[] d = new int[n];
        Arrays.fill(d, -1);
        d[0] = 0;
        ArrayDeque<Integer> q = new ArrayDeque<>();
        q.add(0);
        while (!q.isEmpty()) {
            int x = q.poll();
            for (int[] e : adj.get(x)) if (e[1] <= money && d[e[0]] == -1) { d[e[0]] = d[x] + 1; q.add(e[0]); }
        }
        return d[n - 1] != -1 && d[n - 1] <= k;
    }
}
