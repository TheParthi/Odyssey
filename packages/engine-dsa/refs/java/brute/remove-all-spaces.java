import java.util.*;

class Solution {
    public String solve(String s) {
        String t = s;
        int k = t.indexOf(' ');
        while (k != -1) {
            t = t.substring(0, k) + t.substring(k + 1);
            k = t.indexOf(' ');
        }
        return t;
    }
}
