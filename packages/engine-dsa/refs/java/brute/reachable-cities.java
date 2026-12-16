import java.util.*;

class Solution {
    public int[] solve(int n, int start, int[][] edges) {
        boolean[] seen = new boolean[n];
        seen[start] = true;
        boolean changed = true;
        while (changed) {
            changed = false;
            for (int[] e : edges) {
                if (seen[e[0]] && !seen[e[1]]) {
                    seen[e[1]] = true;
                    changed = true;
                }
            }
        }
        List<Integer> result = new ArrayList<>();
        for (int c = 0; c < n; c++) if (seen[c]) result.add(c);
        int[] out = new int[result.size()];
        for (int i = 0; i < out.length; i++) out[i] = result.get(i);
        return out;
    }
}
