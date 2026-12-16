import java.util.*;

class Solution {
    public int solve(int[] pages, int students) {
        if (students > pages.length) return -1;
        int lo = 0, hi = 0;
        for (int p : pages) { lo = Math.max(lo, p); hi += p; }
        while (lo <= hi) {
            int mid = lo + (hi - lo) / 2;
            int count = 1, load = 0;
            for (int p : pages) {
                if (load + p > mid) { count++; load = p; }
                else load += p;
            }
            if (count <= students) hi = mid - 1;
            else lo = mid + 1;
        }
        return lo;
    }
}
