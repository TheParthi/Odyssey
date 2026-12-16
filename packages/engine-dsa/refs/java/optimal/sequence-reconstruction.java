import java.util.*;

class Solution {
    public boolean solve(int[] nums, int[][] sequences) {
        int n = nums.length;
        List<Integer>[] next = new List[n + 1];
        for (int i = 0; i <= n; i++) next[i] = new ArrayList<>();
        int[] indeg = new int[n + 1];
        for (int[] s : sequences) {
            for (int p = 1; p < s.length; p++) {
                next[s[p - 1]].add(s[p]);
                indeg[s[p]]++;
            }
        }
        ArrayDeque<Integer> q = new ArrayDeque<>();
        for (int v = 1; v <= n; v++) if (indeg[v] == 0) q.add(v);
        while (!q.isEmpty()) {
            if (q.size() > 1) return false;
            int v = q.poll();
            for (int w : next[v]) if (--indeg[w] == 0) q.add(w);
        }
        return true;
    }
}
