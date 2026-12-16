import java.util.*;

class Solution {
    public String solve(int n, String[] grid) {
        List<Integer> rows = new ArrayList<>();
        rows.add(0);
        StringBuilder out = new StringBuilder();
        out.append(grid[0].charAt(0));
        boolean[] seen = new boolean[n];
        for (int d = 1; d < 2 * n - 1; d++) {
            List<Integer> cand = new ArrayList<>();
            for (int r : rows) {
                if (r + 1 < n && !seen[r + 1]) { seen[r + 1] = true; cand.add(r + 1); }
                if (d - r < n && !seen[r]) { seen[r] = true; cand.add(r); }
            }
            char low = 'Z';
            for (int r : cand) { char c = grid[r].charAt(d - r); if (c < low) low = c; }
            List<Integer> next = new ArrayList<>();
            for (int r : cand) { seen[r] = false; if (grid[r].charAt(d - r) == low) next.add(r); }
            rows = next;
            out.append(low);
        }
        return out.toString();
    }
}
