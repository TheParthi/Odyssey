import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        if (n == 0) return 0;
        int[] below = new int[n];
        for (int i = n - 1; i >= 0; i--) {
            int[] row = new int[n];
            row[i] = 1;
            for (int j = i + 1; j < n; j++) {
                if (s.charAt(i) == s.charAt(j)) row[j] = below[j - 1] + 2;
                else row[j] = Math.max(below[j], row[j - 1]);
            }
            below = row;
        }
        return below[n - 1];
    }
}
