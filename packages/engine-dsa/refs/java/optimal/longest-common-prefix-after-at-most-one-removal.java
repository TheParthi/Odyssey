import java.util.*;

class Solution {
    public int solve(String s, String t) {
        int i = 0, j = 0;
        boolean removed = false;
        while (i < s.length() && j < t.length()) {
            if (s.charAt(i) == t.charAt(j)) { i++; j++; }
            else if (!removed) { removed = true; i++; }
            else break;
        }
        return j;
    }
}
