import java.util.*;

class Solution {
    private long count(long x) {
        if (x <= 0) return x + 1;
        String s = Long.toString(x);
        int L = s.length();
        long[] pw = new long[L + 1];
        pw[0] = 1;
        for (int k = 1; k <= L; k++) pw[k] = pw[k - 1] * 9;
        long count = 1;
        for (int k = 1; k < L; k++) count += pw[k];
        int prev = -1;
        boolean ok = true;
        for (int i = 0; i < L; i++) {
            int d = s.charAt(i) - '0';
            int lo = i == 0 ? 1 : 0;
            int choices = Math.max(0, d - lo);
            if (prev >= lo && prev < d) choices--;
            count += choices * pw[L - 1 - i];
            if (d == prev) { ok = false; break; }
            prev = d;
        }
        if (ok) count++;
        return count;
    }

    public int solve(int a, int b) {
        return (int) (count(b) - count((long) a - 1));
    }
}
