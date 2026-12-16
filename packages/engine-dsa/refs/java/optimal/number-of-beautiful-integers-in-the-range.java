import java.util.*;

class Solution {
    private String hs, ls;
    private int n, k;
    private Map<Long, Integer> memo = new HashMap<>();

    private int go(int pos, int diff, int rem, boolean loT, boolean hiT, boolean started) {
        if (pos == n) return started && diff == 0 && rem == 0 ? 1 : 0;
        if (Math.abs(diff) > n - pos) return 0;
        long key = ((((long) pos * 64 + (diff + 20)) * 32 + rem) * 2 + (loT ? 1 : 0)) * 4 + (hiT ? 2 : 0) + (started ? 1 : 0);
        Integer got = memo.get(key);
        if (got != null) return got;
        int from = loT ? ls.charAt(pos) - '0' : 0, to = hiT ? hs.charAt(pos) - '0' : 9, count = 0;
        for (int d = from; d <= to; d++) {
            if (!started && d == 0) count += go(pos + 1, 0, 0, loT && d == from, hiT && d == to, false);
            else count += go(pos + 1, diff + (d % 2 == 0 ? 1 : -1), (rem * 10 + d) % k, loT && d == from, hiT && d == to, true);
        }
        memo.put(key, count);
        return count;
    }

    public int solve(int low, int high, int k) {
        hs = String.valueOf(high);
        StringBuilder sb = new StringBuilder(String.valueOf(low));
        while (sb.length() < hs.length()) sb.insert(0, '0');
        ls = sb.toString();
        n = hs.length();
        this.k = k;
        return go(0, 0, 0, true, true, false);
    }
}
