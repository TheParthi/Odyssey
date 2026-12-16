import java.util.*;

class Solution {
    public int solve(int[][] lights) {
        long lo = Long.MAX_VALUE, hi = Long.MIN_VALUE;
        for (int[] l : lights) {
            lo = Math.min(lo, (long) l[0] - l[1]);
            hi = Math.max(hi, (long) l[0] + l[1]);
        }
        int best = -1;
        long answer = lo;
        for (long x = lo; x <= hi; x++) {
            int bright = 0;
            for (int[] l : lights) if (Math.abs(x - l[0]) <= l[1]) bright++;
            if (bright > best) {
                best = bright;
                answer = x;
            }
        }
        return (int) answer;
    }
}
