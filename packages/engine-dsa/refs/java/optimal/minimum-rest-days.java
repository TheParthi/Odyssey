import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int big = arr.length + 1;
        int r = 0, c = big, g = big;
        for (int x : arr) {
            int nr = 1 + Math.min(r, Math.min(c, g));
            int nc = (x & 1) != 0 ? Math.min(r, g) : big;
            int ng = (x & 2) != 0 ? Math.min(r, c) : big;
            r = nr; c = nc; g = ng;
        }
        return Math.min(r, Math.min(c, g));
    }
}
