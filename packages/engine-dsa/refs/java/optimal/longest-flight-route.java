import java.util.*;

class Solution {
    public int[] solve(int n, int[][] flights) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        int[] indeg = new int[n + 1];
        for (int[] f : flights) { adj.get(f[0]).add(f[1]); indeg[f[1]]++; }
        int[] order = new int[n];
        int cnt = 0;
        for (int c = 1; c <= n; c++) if (indeg[c] == 0) order[cnt++] = c;
        for (int h = 0; h < cnt; h++) for (int v : adj.get(order[h])) if (--indeg[v] == 0) order[cnt++] = v;
        int[] len = new int[n + 1];
        len[n] = 1;
        for (int k = cnt - 1; k >= 0; k--) {
            int u = order[k];
            for (int v : adj.get(u)) if (len[v] > 0 && len[v] + 1 > len[u]) len[u] = len[v] + 1;
        }
        if (len[1] == 0) return new int[0];
        int[] route = new int[len[1]];
        int city = 1, idx = 0;
        route[idx++] = 1;
        while (city != n) {
            int next = n + 1;
            for (int v : adj.get(city)) if (len[v] == len[city] - 1 && v < next) next = v;
            route[idx++] = next;
            city = next;
        }
        return route;
    }
}
