import java.util.*;

class Solution {
    public int solve(int n, int[][] edges) {
        List<Set<Integer>> up = new ArrayList<>();
        for (int i = 0; i < n; i++) up.add(new HashSet<>());
        for (int[] e : edges) up.get(Math.min(e[0], e[1])).add(Math.max(e[0], e[1]));
        int count = 0;
        for (int u = 0; u < n; u++)
            for (int v : up.get(u))
                for (int w : up.get(v))
                    if (up.get(u).contains(w)) count++;
        return count;
    }
}
