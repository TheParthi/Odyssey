import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        if (n == 0) return 0;
        long[] below = new long[n];
        for (int i = n - 1; i >= 0; i--) {
            long[] row = new long[n];
            row[i] = 1;
            for (int j = i + 1; j < n; j++) {
                if (s.charAt(i) == s.charAt(j)) row[j] = below[j] + row[j - 1] + 1;
                else row[j] = below[j] + row[j - 1] - below[j - 1];
            }
            below = row;
        }
        return (int) below[n - 1];
    }
}
