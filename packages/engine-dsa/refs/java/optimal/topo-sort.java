import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); indeg[e[1]]++; }
        List<Integer> ready = new ArrayList<>();
        for (int u = 0; u < n; u++) if (indeg[u] == 0) ready.add(u);
        List<Integer> order = new ArrayList<>();
        while (!ready.isEmpty()) {
            Integer u = Collections.min(ready);
            ready.remove(u);
            order.add(u);
            for (int v : adj.get(u)) {
                if (--indeg[v] == 0) ready.add(v);
            }
        }
        return order.stream().mapToInt(Integer::intValue).toArray();
    }
}
