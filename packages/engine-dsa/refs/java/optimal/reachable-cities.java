import java.util.*;

class Solution {
    public int[] solve(int n, int start, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) adj.get(e[0]).add(e[1]);
        boolean[] seen = new boolean[n];
        seen[start] = true;
        ArrayDeque<Integer> q = new ArrayDeque<>();
        q.add(start);
        while (!q.isEmpty()) {
            int u = q.poll();
            for (int v : adj.get(u)) if (!seen[v]) { seen[v] = true; q.add(v); }
        }
        int cnt = 0;
        for (boolean b : seen) if (b) cnt++;
        int[] res = new int[cnt];
        int k = 0;
        for (int c = 0; c < n; c++) if (seen[c]) res[k++] = c;
        return res;
    }
}
