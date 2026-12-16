import java.util.*;

class Solution {
    private String a, b;

    private int ed(int i, int j) {
        if (i == 0) return j;
        if (j == 0) return i;
        if (a.charAt(i - 1) == b.charAt(j - 1)) return ed(i - 1, j - 1);
        return 1 + Math.min(ed(i, j - 1), Math.min(ed(i - 1, j), ed(i - 1, j - 1)));
    }

    public int solve(String start, String target) {
        a = start;
        b = target;
        return ed(a.length(), b.length());
    }
}
