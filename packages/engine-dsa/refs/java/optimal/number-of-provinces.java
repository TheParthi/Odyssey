import java.util.*;

class Solution {
    public int solve(int[][] adj) {
        int n = adj.length;
        boolean[] seen = new boolean[n];
        int provinces = 0;
        for (int s = 0; s < n; s++) {
            if (seen[s]) continue;
            provinces++;
            seen[s] = true;
            Deque<Integer> stack = new ArrayDeque<>();
            stack.push(s);
            while (!stack.isEmpty()) {
                int u = stack.pop();
                for (int v = 0; v < n; v++) {
                    if (adj[u][v] == 1 && !seen[v]) {
                        seen[v] = true;
                        stack.push(v);
                    }
                }
            }
        }
        return provinces;
    }
}
