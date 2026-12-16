import java.util.*;

class Solution {
    private String s;

    private int ins(int i, int j) {
        if (i >= j) return 0;
        if (s.charAt(i) == s.charAt(j)) return ins(i + 1, j - 1);
        return 1 + Math.min(ins(i + 1, j), ins(i, j - 1));
    }

    public int solve(String s) {
        this.s = s;
        return ins(0, s.length() - 1);
    }
}
