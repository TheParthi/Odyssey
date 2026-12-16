import java.util.*;

class Solution {
    public int solve(int[] colors) {
        int n = colors.length;
        int[] first = new int[n + 1];
        int[] last = new int[n + 1];
        Arrays.fill(first, -1);
        Arrays.fill(last, -1);
        for (int i = 0; i < n; i++) {
            int c = colors[i];
            if (first[c] == -1) first[c] = i;
            last[c] = i;
        }
        int best = 0;
        for (int c = 1; c <= n; c++) {
            if (first[c] == -1) continue;
            for (int i = first[c]; i <= last[c]; i++) {
                if (colors[i] == 0) return -1;
            }
            int depth = 0;
            for (int d = 1; d <= n; d++) {
                if (first[d] == -1) continue;
                if (first[d] < first[c] && first[c] <= last[d] && last[d] < last[c]) return -1;
                if (first[d] <= first[c] && last[c] <= last[d]) depth++;
            }
            best = Math.max(best, depth);
        }
        return best;
    }
}
