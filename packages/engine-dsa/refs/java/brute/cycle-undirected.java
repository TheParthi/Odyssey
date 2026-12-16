import java.util.*;

class Solution {
    public boolean solve(int n, int[][] edges) {
        for (int i = 0; i < edges.length; i++) {
            int a = edges[i][0], b = edges[i][1];
            boolean[] seen = new boolean[n];
            seen[a] = true;
            ArrayDeque<Integer> stack = new ArrayDeque<>();
            stack.push(a);
            while (!stack.isEmpty()) {
                int u = stack.pop();
                for (int j = 0; j < edges.length; j++) {
                    if (j == i) continue;
                    int p = edges[j][0], q = edges[j][1];
                    int v = p == u ? q : q == u ? p : -1;
                    if (v != -1 && !seen[v]) {
                        seen[v] = true;
                        stack.push(v);
                    }
                }
            }
            if (seen[b]) return true;
        }
        return false;
    }
}
