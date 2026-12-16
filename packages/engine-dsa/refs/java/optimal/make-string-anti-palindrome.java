import java.util.*;

class Solution {
    public String solve(String s) {
        char[] cs = s.toCharArray();
        Arrays.sort(cs);
        int n = cs.length, m = n / 2, i = m, j = m;
        if (cs[m] == cs[m - 1]) {
            while (i < n && cs[i] == cs[i - 1]) i++;
            while (j < n && cs[j] == cs[n - 1 - j]) {
                if (i >= n) return "-1";
                char t = cs[i]; cs[i] = cs[j]; cs[j] = t;
                i++;
                j++;
            }
        }
        return new String(cs);
    }
}
