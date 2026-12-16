import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n + 1];
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); indeg[e[1]]++; }
        int[] dist = new int[n + 1];
        int[] queue = new int[n];
        int tail = 0, head = 0, answer = 0;
        for (int s = 1; s <= n; s++) if (indeg[s] == 0) queue[tail++] = s;
        while (head < tail) {
            int u = queue[head++];
            answer = Math.max(answer, dist[u]);
            for (int v : adj.get(u)) {
                dist[v] = Math.max(dist[v], dist[u] + 1);
                if (--indeg[v] == 0) queue[tail++] = v;
            }
        }
        return answer;
    }
}
