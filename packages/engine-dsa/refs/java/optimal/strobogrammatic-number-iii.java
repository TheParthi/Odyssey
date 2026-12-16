import java.util.*;

class Solution {
    private static final char[][] PAIRS = { {'0','0'}, {'1','1'}, {'6','9'}, {'8','8'}, {'9','6'} };

    private List<String> grow(int k, int n) {
        if (k == 0) return new ArrayList<>(List.of(""));
        if (k == 1) return new ArrayList<>(List.of("0", "1", "8"));
        List<String> inner = grow(k - 2, n), out = new ArrayList<>();
        for (char[] p : PAIRS) {
            if (p[0] == '0' && k == n) continue;
            for (String mid : inner) out.add(p[0] + mid + p[1]);
        }
        return out;
    }

    public int solve(String low, String high) {
        int count = 0;
        for (int n = low.length(); n <= high.length(); n++)
            for (String s : grow(n, n))
                if ((n > low.length() || s.compareTo(low) >= 0) && (n < high.length() || s.compareTo(high) <= 0)) count++;
        return count;
    }
}
