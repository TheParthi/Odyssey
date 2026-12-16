import java.util.*;

class Solution {
    public int solve(int[] colors, int[][] edges) {
        int n = colors.length;
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            adj.get(e[0]).add(e[1]);
            adj.get(e[1]).add(e[0]);
        }
        int[] parent = new int[n];
        Arrays.fill(parent, -1);
        List<Integer> order = new ArrayList<>();
        order.add(0);
        int h = 0;
        while (h < order.size()) {
            int x = order.get(h);
            h++;
            for (int y : adj.get(x)) {
                if (y != parent[x]) {
                    parent[y] = x;
                    order.add(y);
                }
            }
        }
        int best = 0;
        for (int v = 0; v < n; v++) {
            Deque<Integer> stack = new ArrayDeque<>();
            stack.push(v);
            int count = 0;
            boolean ok = true;
            while (!stack.isEmpty()) {
                int x = stack.pop();
                count++;
                if (colors[x] != colors[v]) ok = false;
                for (int y : adj.get(x)) {
                    if (y != parent[x]) stack.push(y);
                }
            }
            if (ok && count > best) best = count;
        }
        return best;
    }
}
