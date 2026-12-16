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

    public int solve(int n, int[][] connections) {
        if (n == 1) return 0;
        int[][] order = connections.clone();
        Arrays.sort(order, (p, q) -> Integer.compare(p[2], q[2]));
        parent = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
        int total = 0, used = 0;
        for (int[] e : order) {
            int ra = find(e[0]), rb = find(e[1]);
            if (ra == rb) continue;
            parent[ra] = rb;
            total += e[2];
            if (++used == n - 1) break;
        }
        return used == n - 1 ? total : -1;
    }
}
