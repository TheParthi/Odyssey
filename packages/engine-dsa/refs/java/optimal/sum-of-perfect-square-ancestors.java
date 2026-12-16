import java.util.*;

class Solution {
    List<Integer>[] adj;
    long[] core;
    Map<Long, Integer> count = new HashMap<>();
    int total = 0;

    @SuppressWarnings("unchecked")
    public int solve(int n, int[][] edges, int[] nums) {
        adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] e : edges) { adj[e[0]].add(e[1]); adj[e[1]].add(e[0]); }
        core = new long[n];
        for (int i = 0; i < n; i++) {
            long x = nums[i], k = 1;
            for (long f = 2; f * f <= x; f++) {
                while (x % (f * f) == 0) x /= f * f;
                if (x % f == 0) { x /= f; k *= f; }
            }
            core[i] = k * x;
        }
        walk(0, -1);
        return total;
    }

    void walk(int node, int from) {
        long key = core[node];
        int c = count.getOrDefault(key, 0);
        total += c;
        count.put(key, c + 1);
        for (int next : adj[node]) if (next != from) walk(next, node);
        count.put(key, count.get(key) - 1);
    }
}
