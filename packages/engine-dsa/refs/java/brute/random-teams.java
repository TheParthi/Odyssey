import java.util.*;

class Solution {
    long low, high;
    int m, count;
    void split(long left, long smallest, long pairs) {
        if (count == m) {
            if (left == 0) { low = Math.min(low, pairs); high = Math.max(high, pairs); }
            return;
        }
        for (long s = smallest; s * (m - count) <= left; s++) {
            count++;
            split(left - s, s, pairs + s * (s - 1) / 2);
            count--;
        }
    }
    public int[] solve(int n, int m) {
        this.m = m;
        low = (long) n * n;
        high = -1;
        split(n, 1, 0);
        return new int[]{(int) low, (int) high};
    }
}
