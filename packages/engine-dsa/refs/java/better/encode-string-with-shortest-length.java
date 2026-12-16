import java.util.*;

class Solution {
    Map<String, String> memo = new HashMap<>();
    String enc(String t) {
        if (t.isEmpty()) return "";
        String got = memo.get(t);
        if (got != null) return got;
        String best = t.charAt(0) + enc(t.substring(1));
        for (int p = 1; p * 2 <= t.length(); p++) {
            for (int r = 2; r * p <= t.length(); r++) {
                if (!t.substring(0, r * p).equals(t.substring(0, p).repeat(r))) break;
                String block = r + "[" + enc(t.substring(0, p)) + "]";
                if (block.length() < r * p) {
                    String c = block + enc(t.substring(r * p));
                    if (c.length() < best.length() || (c.length() == best.length() && c.compareTo(best) < 0)) best = c;
                }
            }
        }
        memo.put(t, best);
        return best;
    }
    public String solve(String s) { return enc(s); }
}
