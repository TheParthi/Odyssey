import java.util.*;

class Solution {
    public int[] solve(String s) {
        int n = s.length();
        int[] cnt = new int[n];
        for (int j = 0; j < n; j++) {
            int len = 0;
            while (j + len < n && s.charAt(j + len) == s.charAt(len)) {
                cnt[len] += 1;
                len++;
            }
        }
        return cnt;
    }
}
