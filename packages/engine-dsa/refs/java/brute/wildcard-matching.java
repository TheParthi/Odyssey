import java.util.*;

class Solution {
    private String s, p;

    private boolean match(int i, int j) {
        if (j == 0) return i == 0;
        if (p.charAt(j - 1) == '*') return match(i, j - 1) || (i > 0 && match(i - 1, j));
        if (i == 0) return false;
        if (p.charAt(j - 1) == '?' || p.charAt(j - 1) == s.charAt(i - 1)) return match(i - 1, j - 1);
        return false;
    }

    public boolean solve(String str, String pat) {
        s = str;
        p = pat;
        return match(s.length(), p.length());
    }
}
