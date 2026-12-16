import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        for (int len = n - 1; len >= 1; len--) {
            for (int i = 0; i + len <= n; i++) {
                for (int j = i + 1; j + len <= n; j++) {
                    if (s.substring(i, i + len).equals(s.substring(j, j + len))) {
                        return len;
                    }
                }
            }
        }
        return 0;
    }
}
