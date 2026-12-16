import java.util.*;

class Solution {
    private int n;
    private int[][] edges;
    private Integer[] order;

    private long kruskal(int skip, int force) {
        int[] root = new int[n];
        for (int i = 0; i < n; i++) root[i] = i;
        long weight = 0;
        int parts = n;
        for (int k = -1; k < order.length; k++) {
            int i = k < 0 ? force : order[k];
            if (i < 0 || i == skip) continue;
            int a = edges[i][0];
            while (root[a] != a) a = root[a];
            int b = edges[i][1];
            while (root[b] != b) b = root[b];
            if (a == b) continue;
            root[a] = b;
            weight += edges[i][2];
            parts--;
            if (parts == 1) break;
        }
        return parts == 1 ? weight : Long.MAX_VALUE;
    }

    public int[][] solve(int n, int[][] edges) {
        this.n = n;
        this.edges = edges;
        this.order = new Integer[edges.length];
        for (int i = 0; i < edges.length; i++) order[i] = i;
        Arrays.sort(order, (p, q) -> edges[p][2] - edges[q][2]);
        long base = kruskal(-1, -1);
        List<Integer> critical = new ArrayList<>();
        List<Integer> pseudo = new ArrayList<>();
        for (int e = 0; e < edges.length; e++) {
            long without = kruskal(e, -1);
            if (without > base) {
                critical.add(e);
                continue;
            }
            if (kruskal(-1, e) == base) pseudo.add(e);
        }
        int[][] out = new int[2][];
        out[0] = new int[critical.size()];
        for (int i = 0; i < out[0].length; i++) out[0][i] = critical.get(i);
        out[1] = new int[pseudo.size()];
        for (int i = 0; i < out[1].length; i++) out[1][i] = pseudo.get(i);
        return out;
    }
}
