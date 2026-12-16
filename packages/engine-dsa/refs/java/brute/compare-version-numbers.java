import java.util.*;

class Solution {
    public int solve(String version1, String version2) {
        String[] p1 = version1.split("\\.", -1);
        String[] p2 = version2.split("\\.", -1);
        long[] a = new long[p1.length];
        long[] b = new long[p2.length];
        for (int i = 0; i < p1.length; i++) {
            a[i] = Long.parseLong(p1[i]);
        }
        for (int i = 0; i < p2.length; i++) {
            b[i] = Long.parseLong(p2[i]);
        }
        int len = Math.max(a.length, b.length);
        for (int k = 0; k < len; k++) {
            long x = k < a.length ? a[k] : 0;
            long y = k < b.length ? b[k] : 0;
            if (x < y) {
                return -1;
            }
            if (x > y) {
                return 1;
            }
        }
        return 0;
    }
}
