import java.util.*;

class Solution {
    long[] debts;
    int settle(int start) {
        int best = Integer.MAX_VALUE / 2;
        while (start < debts.length && debts[start] == 0) start++;
        if (start == debts.length) return 0;
        for (int j = start + 1; j < debts.length; j++) {
            if (debts[j] * debts[start] < 0) {
                debts[j] += debts[start];
                best = Math.min(best, 1 + settle(start + 1));
                debts[j] -= debts[start];
            }
        }
        return best;
    }
    public int solve(int[][] transactions) {
        long[] bal = new long[12];
        for (int[] t : transactions) { bal[t[0]] += t[2]; bal[t[1]] -= t[2]; }
        List<Long> d = new ArrayList<>();
        for (long b : bal) if (b != 0) d.add(b);
        debts = new long[d.size()];
        for (int i = 0; i < debts.length; i++) debts[i] = d.get(i);
        return settle(0);
    }
}
