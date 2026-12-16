import java.util.*;

class Solution {
    public int[] solve(long n) {
        long x = n;
        int lo = (int) (x % 10), hi = lo;
        x /= 10;
        while (x > 0) {
            int d = (int) (x % 10);
            if (d < lo) lo = d;
            if (d > hi) hi = d;
            x /= 10;
        }
        return new int[] { lo, hi };
    }
}
