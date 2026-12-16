import java.util.*;

class Solution {
    public int solve(int[] start, int[] end) {
        int n = start.length, best = 0;
        for (int mask = 1; mask < (1 << n); mask++) {
            List<Integer> picked = new ArrayList<>();
            for (int i = 0; i < n; i++) if (((mask >> i) & 1) == 1) picked.add(i);
            picked.sort((a, b) -> Integer.compare(start[a], start[b]));
            boolean ok = true;
            for (int k = 1; k < picked.size() && ok; k++)
                if (start[picked.get(k)] <= end[picked.get(k - 1)]) ok = false;
            if (ok) best = Math.max(best, picked.size());
        }
        return best;
    }
}
