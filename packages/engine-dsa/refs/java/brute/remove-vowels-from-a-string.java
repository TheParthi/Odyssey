import java.util.*;

class Solution {
    public String solve(String s) {
        String t = s;
        int i = 0;
        while (i < t.length()) {
            if ("aeiou".indexOf(t.charAt(i)) >= 0) t = t.substring(0, i) + t.substring(i + 1);
            else i++;
        }
        return t;
    }
}
