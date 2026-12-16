import java.util.*;

class Solution {
    public int solve(int n, int[][] logs) {
        int[][] order = logs.clone();
        Arrays.sort(order, (p, q) -> Integer.compare(p[0], q[0]));
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i < n; i++) adj.add(new ArrayList<>());
        for (int[] l : order) {
            adj.get(l[1]).add(l[2]);
            adj.get(l[2]).add(l[1]);
            boolean[] seen = new boolean[n];
            seen[0] = true;
            ArrayDeque<Integer> queue = new ArrayDeque<>();
            queue.add(0);
            int count = 1;
            while (!queue.isEmpty()) {
                int x = queue.poll();
                for (int y : adj.get(x)) if (!seen[y]) { seen[y] = true; count++; queue.add(y); }
            }
            if (count == n) return l[0];
        }
        return -1;
    }
}
