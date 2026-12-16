import java.util.*;

class Solution {
    public int solve(int[][] transactions) {
        long[] bal = new long[12];
        for (int[] t : transactions) { bal[t[0]] += t[2]; bal[t[1]] -= t[2]; }
        List<Long> debts = new ArrayList<>();
        for (long b : bal) if (b != 0) debts.add(b);
        int m = debts.size(), full = (1 << m) - 1;
        long[] sum = new long[full + 1];
        int[] groups = new int[full + 1];
        for (int mask = 1; mask <= full; mask++) {
            int low = Integer.numberOfTrailingZeros(mask);
            sum[mask] = sum[mask ^ (1 << low)] + debts.get(low);
            for (int i = 0; i < m; i++) if (((mask >> i) & 1) == 1) groups[mask] = Math.max(groups[mask], groups[mask ^ (1 << i)]);
            if (sum[mask] == 0) groups[mask]++;
        }
        return m - groups[full];
    }
}
