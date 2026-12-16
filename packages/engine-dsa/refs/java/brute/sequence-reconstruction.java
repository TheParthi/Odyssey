import java.util.*;

class Solution {
    private List<List<Integer>> before;
    private boolean[] placed;
    private int n, found;

    public boolean solve(int[] nums, int[][] sequences) {
        n = nums.length;
        before = new ArrayList<>();
        for (int i = 0; i <= n; i++) before.add(new ArrayList<>());
        for (int[] s : sequences)
            for (int p = 1; p < s.length; p++) before.get(s[p]).add(s[p - 1]);
        placed = new boolean[n + 1];
        found = 0;
        extend(0);
        return found == 1;
    }

    private void extend(int size) {
        if (size == n) {
            found++;
            return;
        }
        for (int v = 1; v <= n; v++) {
            if (found < 2 && !placed[v]) {
                boolean ok = true;
                for (int w : before.get(v)) if (!placed[w]) { ok = false; break; }
                if (!ok) continue;
                placed[v] = true;
                extend(size + 1);
                placed[v] = false;
            }
        }
    }
}
