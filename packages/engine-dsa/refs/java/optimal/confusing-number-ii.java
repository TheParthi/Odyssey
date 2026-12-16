import java.util.*;

class Solution {
    private static final int[] DIGITS = { 0, 1, 6, 8, 9 };
    private static final int[] TURN = { 0, 1, -1, -1, -1, -1, 9, -1, 8, 6 };
    private int count;
    private long n;

    private void build(long num, long rot, long place) {
        if (num != rot) count++;
        for (int d : DIGITS) {
            long next = num * 10 + d;
            if (next > n) break;
            build(next, TURN[d] * place + rot, place * 10);
        }
    }

    public int solve(int n) {
        this.n = n;
        count = 0;
        for (int d : new int[] { 1, 6, 8, 9 }) {
            if (d > n) break;
            build(d, TURN[d], 10);
        }
        return count;
    }
}
