import java.util.*;

class Solution {
    public int[] solve(int n, int[][] edges) {
        List<List<Integer>> rev = new ArrayList<>();
        for (int i = 0; i < n; i++) rev.add(new ArrayList<>());
        int[] outdeg = new int[n];
        for (int[] e : edges) {
            rev.get(e[1]).add(e[0]);
            outdeg[e[0]]++;
        }
        ArrayDeque<Integer> queue = new ArrayDeque<>();
        for (int u = 0; u < n; u++) if (outdeg[u] == 0) queue.add(u);
        boolean[] safe = new boolean[n];
        while (!queue.isEmpty()) {
            int v = queue.poll();
            safe[v] = true;
            for (int u : rev.get(v)) {
                if (--outdeg[u] == 0) queue.add(u);
            }
        }
        List<Integer> out = new ArrayList<>();
        for (int u = 0; u < n; u++) if (safe[u]) out.add(u);
        return out.stream().mapToInt(Integer::intValue).toArray();
    }
}
