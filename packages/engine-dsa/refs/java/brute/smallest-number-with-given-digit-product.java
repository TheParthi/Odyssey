import java.util.*;

class Solution {
    List<String> found = new ArrayList<>();
    StringBuilder pick = new StringBuilder();
    void grow(long rest, int low) {
        if (rest == 1) { found.add(pick.toString()); return; }
        for (int d = low; d <= 9; d++) {
            if (rest % d == 0) { pick.append((char) ('0' + d)); grow(rest / d, d); pick.setLength(pick.length() - 1); }
        }
    }
    public String solve(int n) {
        if (n == 1) return "1";
        grow(n, 2);
        if (found.isEmpty()) return "-1";
        String best = found.get(0);
        for (String s : found) if (s.length() < best.length() || (s.length() == best.length() && s.compareTo(best) < 0)) best = s;
        return best;
    }
}
