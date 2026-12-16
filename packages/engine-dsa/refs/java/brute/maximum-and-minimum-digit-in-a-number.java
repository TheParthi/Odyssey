import java.util.*;

class Solution {
    public int[] solve(long n) {
        String text = Long.toString(n);
        int lo = -1, hi = -1;
        for (int d = 0; d <= 9; d++) {
            if (text.indexOf((char) ('0' + d)) >= 0) {
                if (lo == -1) lo = d;
                hi = d;
            }
        }
        return new int[] { lo, hi };
    }
}
