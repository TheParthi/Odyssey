import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        boolean[] placed = new boolean[n];
        int[] order = new int[n];
        for (int cnt = 0; cnt < n; cnt++) {
            boolean[] blocked = new boolean[n];
            for (int[] e : edges) if (!placed[e[0]]) blocked[e[1]] = true;
            int u = 0;
            while (placed[u] || blocked[u]) u++;
            placed[u] = true;
            order[cnt] = u;
        }
        return order;
    }
}
