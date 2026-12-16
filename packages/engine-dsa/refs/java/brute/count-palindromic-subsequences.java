import java.util.*;

class Solution {
    private String s;

    private long count(int i, int j) {
        if (i > j) return 0;
        if (i == j) return 1;
        if (s.charAt(i) == s.charAt(j)) return count(i + 1, j) + count(i, j - 1) + 1;
        return count(i + 1, j) + count(i, j - 1) - count(i + 1, j - 1);
    }

    public int solve(String s) {
        this.s = s;
        return (int) count(0, s.length() - 1);
    }
}
