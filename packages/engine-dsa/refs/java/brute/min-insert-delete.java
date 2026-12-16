import java.util.*;

class Solution {
    private String a, b;

    private int ops(int i, int j) {
        if (i == 0 || j == 0) return i + j;
        if (a.charAt(i - 1) == b.charAt(j - 1)) return ops(i - 1, j - 1);
        return 1 + Math.min(ops(i - 1, j), ops(i, j - 1));
    }

    public int solve(String str1, String str2) {
        a = str1;
        b = str2;
        return ops(a.length(), b.length());
    }
}
