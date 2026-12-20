import java.util.*;

class Solution {
    private boolean go(String s, int i, int j) {
        if (i >= j) return true;
        if (s.charAt(i) != s.charAt(j)) return false;
        return go(s, i + 1, j - 1);
    }

    public boolean solve(String s) {
        return go(s, 0, s.length() - 1);
    }
}
