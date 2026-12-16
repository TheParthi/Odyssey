import java.util.*;

class Solution {
    public int solve(int[] sweetness, int k) {
        long total = 0;
        for (int s : sweetness) total += s;
        long lo = 1, hi = total / (k + 1), best = 1;
        while (lo <= hi) {
            long mid = (lo + hi) / 2;
            long pieces = 0, cur = 0;
            for (int s : sweetness) { cur += s; if (cur >= mid) { pieces++; cur = 0; } }
            if (pieces >= k + 1) { best = mid; lo = mid + 1; } else hi = mid - 1;
        }
        return (int) best;
    }
}
