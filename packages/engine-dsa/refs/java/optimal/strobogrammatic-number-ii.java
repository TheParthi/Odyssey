import java.util.*;

class Solution {
    private static final String[][] PAIRS = { { "0", "0" }, { "1", "1" }, { "6", "9" }, { "8", "8" }, { "9", "6" } };
    private int n;

    public String[] solve(int n) {
        this.n = n;
        return grow(n).toArray(new String[0]);
    }

    private List<String> grow(int k) {
        if (k == 0) return new ArrayList<>(List.of(""));
        if (k == 1) return new ArrayList<>(List.of("0", "1", "8"));
        List<String> inner = grow(k - 2), out = new ArrayList<>();
        for (String[] p : PAIRS) {
            if (p[0].equals("0") && k == n) continue;
            for (String mid : inner) out.add(p[0] + mid + p[1]);
        }
        return out;
    }
}
