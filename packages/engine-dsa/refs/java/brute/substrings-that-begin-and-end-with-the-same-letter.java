import java.util.*;

class Solution {
    public int solve(String s) {
        int count = 0;
        int n = s.length();
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                if (s.charAt(i) == s.charAt(j)) {
                    count++;
                }
            }
        }
        return count;
    }
}
