import java.util.*;

class Solution {
    private String s;
    private int cost1;
    private int cost2;

    public int solve(String s, int cost1, int cost2) {
        this.s = s;
        this.cost1 = cost1;
        this.cost2 = cost2;
        return (int) best(0, s.length());
    }

    private long best(int lo, int len) {
        int ones = 0;
        for (int i = lo; i < lo + len; i++) {
            if (s.charAt(i) == '1') ones++;
        }
        long own = ones == 0 ? cost2 : (long) len * ones * cost1;
        if (len % 2 == 1) return own;
        int half = len / 2;
        long split = best(lo, half) + best(lo + half, half);
        return Math.min(own, split);
    }
}
