import java.util.*;

class Solution {
    private boolean isPal(String t) {
        return t.equals(new StringBuilder(t).reverse().toString());
    }

    public String[][] solve(String s) {
        List<String[]> out = new ArrayList<>();
        int n = s.length();
        long limit = n == 0 ? 1 : 1L << (n - 1);
        for (long mask = 0; mask < limit; mask++) {
            List<String> parts = new ArrayList<>();
            int from = 0;
            for (int k = 1; k <= n; k++) {
                if (k < n && ((mask >> (k - 1)) & 1) == 0) continue;
                parts.add(s.substring(from, k));
                from = k;
            }
            boolean ok = true;
            for (String p : parts) if (!isPal(p)) ok = false;
            if (ok) out.add(parts.toArray(new String[0]));
        }
        return out.toArray(new String[0][]);
    }
}
