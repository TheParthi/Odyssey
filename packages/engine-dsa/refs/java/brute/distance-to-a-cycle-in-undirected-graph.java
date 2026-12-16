import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        boolean[] onCycle = new boolean[n];
        for (int[] e : edges) {
            int u = e[0], v = e[1];
            boolean[] seen = new boolean[n];
            seen[u] = true;
            Deque<Integer> stack = new ArrayDeque<>();
            stack.push(u);
            while (!stack.isEmpty()) {
                int x = stack.pop();
                for (int y : adj.get(x)) {
                    if (!seen[y] && !(x == u && y == v)) {
                        seen[y] = true;
                        stack.push(y);
                    }
                }
            }
            if (seen[v]) {
                onCycle[u] = true;
                onCycle[v] = true;
            }
        }
        int[] dist = new int[n];
        for (int s = 0; s < n; s++) {
            int[] level = new int[n];
            Arrays.fill(level, -1);
            level[s] = 0;
            int[] queue = new int[n];
            int head = 0, tail = 0;
            queue[tail++] = s;
            while (!onCycle[queue[head]]) {
                int x = queue[head++];
                for (int y : adj.get(x)) {
                    if (level[y] == -1) {
                        level[y] = level[x] + 1;
                        queue[tail++] = y;
                    }
                }
            }
            dist[s] = level[queue[head]];
        }
        return dist;
    }
}
