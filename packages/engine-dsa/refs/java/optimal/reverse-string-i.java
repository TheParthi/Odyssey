import java.util.*;

class Solution {
    public String[] solve(String[] s) {
        for (int i = 0, j = s.length - 1; i < j; i++, j--) {
            String t = s[i]; s[i] = s[j]; s[j] = t;
        }
        return s;
    }
}
