import java.util.*;

class Solution {
    public int solve(int[] nums) {
        long m1 = Long.MIN_VALUE, m2 = Long.MIN_VALUE, m3 = Long.MIN_VALUE, n1 = Long.MAX_VALUE, n2 = Long.MAX_VALUE;
        for (int v : nums) {
            long x = v;
            if (x > m1) { m3 = m2; m2 = m1; m1 = x; }
            else if (x > m2) { m3 = m2; m2 = x; }
            else if (x > m3) m3 = x;
            if (x < n1) { n2 = n1; n1 = x; }
            else if (x < n2) n2 = x;
        }
        return (int) Math.max(m1 * m2 * m3, n1 * n2 * m1);
    }
}
