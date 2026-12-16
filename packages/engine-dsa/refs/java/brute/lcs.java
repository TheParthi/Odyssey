import java.util.*;

class Solution {
    private String a, b;

    private int f(int i, int j) {
        if (i == 0 || j == 0) return 0;
        if (a.charAt(i - 1) == b.charAt(j - 1)) return 1 + f(i - 1, j - 1);
        return Math.max(f(i - 1, j), f(i, j - 1));
    }

    public int solve(String a, String b) {
        this.a = a;
        this.b = b;
        return f(a.length(), b.length());
    }
}
