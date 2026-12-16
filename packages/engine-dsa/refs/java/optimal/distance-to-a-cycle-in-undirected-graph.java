import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<Integer>[] adj = new List[n];
        for (int i = 0; i < n; i++) adj[i] = new ArrayList<>();
        for (int[] e : edges) {
            adj[e[0]].add(e[1]);
            adj[e[1]].add(e[0]);
        }
        int[] deg = new int[n];
        int[] queue = new int[n + 1];
        int head = 0, tail = 0;
        for (int u = 0; u < n; u++) {
            deg[u] = adj[u].size();
            if (deg[u] == 1) queue[tail++] = u;
        }
        while (head < tail) {
            int u = queue[head++];
            for (int v : adj[u]) if (--deg[v] == 1) queue[tail++] = v;
        }
        int[] dist = new int[n];
        head = 0;
        tail = 0;
        for (int u = 0; u < n; u++) {
            dist[u] = deg[u] >= 2 ? 0 : -1;
            if (dist[u] == 0) queue[tail++] = u;
        }
        while (head < tail) {
            int u = queue[head++];
            for (int v : adj[u]) {
                if (dist[v] == -1) {
                    dist[v] = dist[u] + 1;
                    queue[tail++] = v;
                }
            }
        }
        return dist;
    }
}
