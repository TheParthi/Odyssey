import java.util.*;

class Solution {
    public int solve(int[] favorite) {
        int n = favorite.length;
        int[] indeg = new int[n];
        for (int f : favorite) indeg[f]++;
        int[] depth = new int[n];
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        for (int i = 0; i < n; i++) if (indeg[i] == 0) queue.add(i);
        while (!queue.isEmpty()) {
            int u = queue.poll(), v = favorite[u];
            depth[v] = Math.max(depth[v], depth[u] + 1);
            if (--indeg[v] == 0) queue.add(v);
        }
        int bigCycle = 0, pairs = 0;
        for (int i = 0; i < n; i++) {
            if (indeg[i] == 0) continue;
            int len = 0, cur = i;
            while (indeg[cur] > 0) { indeg[cur] = 0; len++; cur = favorite[cur]; }
            if (len == 2) pairs += 2 + depth[i] + depth[favorite[i]];
            else bigCycle = Math.max(bigCycle, len);
        }
        return Math.max(bigCycle, pairs);
    }
}
