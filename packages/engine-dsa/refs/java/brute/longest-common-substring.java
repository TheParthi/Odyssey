import java.util.*;

class Solution {
    private String a, b;

    private int run(int i, int j) {
        if (i == 0 || j == 0 || a.charAt(i - 1) != b.charAt(j - 1)) return 0;
        return 1 + run(i - 1, j - 1);
    }

    public int solve(String str1, String str2) {
        a = str1;
        b = str2;
        int best = 0;
        for (int i = 1; i <= a.length(); i++)
            for (int j = 1; j <= b.length(); j++) best = Math.max(best, run(i, j));
        return best;
    }
}
