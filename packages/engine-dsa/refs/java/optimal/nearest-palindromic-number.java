import java.util.*;

class Solution {
    public String solve(String n) {
        int len = n.length();
        long value = Long.parseLong(n);
        long half = Long.parseLong(n.substring(0, (len + 1) / 2));
        List<Long> cands = new ArrayList<>();
        long p = 1;
        for (int i = 0; i < len; i++) p *= 10;
        cands.add(p + 1);
        cands.add(p / 10 - 1);
        for (int delta = -1; delta <= 1; delta++) {
            String left = String.valueOf(half + delta);
            String pref = left.substring(0, Math.min(left.length(), len / 2));
            cands.add(Long.parseLong(left + new StringBuilder(pref).reverse()));
        }
        long best = -1;
        for (long x : cands) {
            if (x != value && (best == -1 || Math.abs(x - value) < Math.abs(best - value)
                    || (Math.abs(x - value) == Math.abs(best - value) && x < best))) best = x;
        }
        return String.valueOf(best);
    }
}
