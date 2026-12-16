import java.util.*;

class Solution {
    private List<List<Integer>> adj = new ArrayList<>();
    private List<Integer> best = new ArrayList<>(), route = new ArrayList<>();
    private int n;

    private void explore(int city) {
        if (city == n) {
            if (route.size() > best.size()) best = new ArrayList<>(route);
            return;
        }
        for (int next : adj.get(city)) {
            route.add(next);
            explore(next);
            route.remove(route.size() - 1);
        }
    }

    public int[] solve(int n, int[][] flights) {
        this.n = n;
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int[] f : flights) adj.get(f[0]).add(f[1]);
        for (List<Integer> l : adj) Collections.sort(l);
        route.add(1);
        explore(1);
        int[] out = new int[best.size()];
        for (int i = 0; i < out.length; i++) out[i] = best.get(i);
        return out;
    }
}
