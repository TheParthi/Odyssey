import java.util.*;

class Solution {
    private String s;

    private int best(int i, int j) {
        if (i > j) return 0;
        if (i == j) return 1;
        if (s.charAt(i) == s.charAt(j)) return 2 + best(i + 1, j - 1);
        return Math.max(best(i + 1, j), best(i, j - 1));
    }

    public int solve(String s) {
        this.s = s;
        return best(0, s.length() - 1);
    }
}
