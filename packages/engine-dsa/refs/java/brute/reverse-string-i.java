import java.util.*;

class Solution {
    private void go(String[] s, int i, int j) {
        if (i >= j) return;
        String t = s[i];
        s[i] = s[j];
        s[j] = t;
        go(s, i + 1, j - 1);
    }

    public String[] solve(String[] s) {
        go(s, 0, s.length - 1);
        return s;
    }
}
