import java.util.*;

class Solution {
    List<List<Integer>> adj = new ArrayList<>();
    int n;
    int[] bfs(int src) {
        int[] d = new int[n];
        Arrays.fill(d, -1);
        d[src] = 0;
        ArrayDeque<Integer> q = new ArrayDeque<>();
        q.add(src);
        while (!q.isEmpty()) { int x = q.poll(); for (int y : adj.get(x)) if (d[y] == -1) { d[y] = d[x] + 1; q.add(y); } }
        return d;
    }
    int argmax(int[] d) { int b = 0; for (int i = 1; i < d.length; i++) if (d[i] > d[b]) b = i; return b; }
    public String solve(int n, int[][] edges) {
        this.n = n;
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) { adj.get(e[0]).add(e[1]); adj.get(e[1]).add(e[0]); }
        int a = argmax(bfs(0));
        int[] da = bfs(a);
        int b = argmax(da), D = da[b];
        int[] db = bfs(b);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < n; i++) sb.append(Math.max(da[i], db[i]) == D ? '1' : '0');
        return sb.toString();
    }
}
