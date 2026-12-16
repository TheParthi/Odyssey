import java.util.*;

class Solution {
    public String solve(String num, int k) {
        int n = num.length();
        String best = null;
        for (int mask = 0; mask < (1 << n); mask++) {
            if (Integer.bitCount(mask) != n - k) continue;
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < n; i++) if ((mask & (1 << i)) != 0) sb.append(num.charAt(i));
            String kept = sb.toString();
            if (best == null || kept.compareTo(best) < 0) best = kept;
        }
        String b = best == null ? "" : best;
        int z = 0;
        while (z < b.length() && b.charAt(z) == '0') z++;
        String trimmed = b.substring(z);
        return trimmed.isEmpty() ? "0" : trimmed;
    }
}
