import java.util.*;

class Solution {
    public int[] solve(int[][] edges) {
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= edges.length; i++) adj.add(new ArrayList<>());
        for (int[] e : edges) {
            int u = e[0], v = e[1];
            HashSet<Integer> seen = new HashSet<>();
            seen.add(u);
            ArrayDeque<Integer> stack = new ArrayDeque<>();
            stack.push(u);
            while (!stack.isEmpty()) {
                int x = stack.pop();
                for (int y : adj.get(x)) if (seen.add(y)) stack.push(y);
            }
            if (seen.contains(v)) return new int[]{u, v};
            adj.get(u).add(v);
            adj.get(v).add(u);
        }
        return new int[0];
    }
}
