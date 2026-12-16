import java.util.*;

class Solution {
    private long[] parity(int[] arr) {
        long[] c = new long[2];
        for (int x : arr) c[Integer.bitCount(x) & 1]++;
        return c;
    }

    public int solve(int[] a, int[] b, int[] c) {
        long[] pa = parity(a), pb = parity(b), pc = parity(c);
        long even = pa[0] * pb[0] + pa[1] * pb[1];
        long odd = pa[0] * pb[1] + pa[1] * pb[0];
        return (int) (even * pc[0] + odd * pc[1]);
    }
}
