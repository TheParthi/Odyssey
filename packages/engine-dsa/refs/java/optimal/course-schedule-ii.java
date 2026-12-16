import java.util.*;

class Solution {
    public int[] solve(int n, int[][] prereq) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n];
        for (int[] e : prereq) { adj.get(e[1]).add(e[0]); indeg[e[0]]++; }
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
        return order.size() == n ? order.stream().mapToInt(Integer::intValue).toArray() : new int[0];
    }
}
