import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        StringBuilder rev = new StringBuilder();
        for (int k = n - 1; k >= 0; k--) rev.append(s.charAt(k));
        for (int i = 0; i < n; i++) {
            if (s.charAt(i) == rev.charAt(i)) return i;
        }
        return -1;
    }
}
