import java.util.*;

class Solution {
    public int solve(int[] pages, int m) {
        if (m > pages.length) return -1;
        long lo = 0, hi = 0;
        for (int p : pages) {
            lo = Math.max(lo, p);
            hi += p;
        }
        while (lo < hi) {
            long cap = (lo + hi) / 2;
            int students = 1;
            long load = 0;
            for (int p : pages) {
                if (load + p > cap) {
                    students++;
                    load = 0;
                }
                load += p;
            }
            if (students <= m) hi = cap; else lo = cap + 1;
        }
        return (int) lo;
    }
}
