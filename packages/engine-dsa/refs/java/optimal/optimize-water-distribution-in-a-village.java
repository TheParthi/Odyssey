import java.util.*;

class Solution {
    int[] parent;

    int find(int x) {
        while (parent[x] != x) {
            parent[x] = parent[parent[x]];
            x = parent[x];
        }
        return x;
    }

    public int solve(int n, int[] wells, int[][] pipes) {
        List<int[]> edges = new ArrayList<>();
        for (int i = 0; i < wells.length; i++) edges.add(new int[] { 0, i + 1, wells[i] });
        for (int[] p : pipes) edges.add(p);
        edges.sort((x, y) -> Integer.compare(x[2], y[2]));
        parent = new int[n + 1];
        for (int i = 0; i <= n; i++) parent[i] = i;
        int total = 0, used = 0;
        for (int[] e : edges) {
            int ra = find(e[0]), rb = find(e[1]);
            if (ra == rb) continue;
            parent[ra] = rb;
            total += e[2];
            if (++used == n) break;
        }
        return total;
    }
}
