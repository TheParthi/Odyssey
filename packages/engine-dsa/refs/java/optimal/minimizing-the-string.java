import java.util.*;

class Solution {
    public String solve(String s) {
        for (int i = 0; i + 1 < s.length(); i++)
            if (s.charAt(i) > s.charAt(i + 1)) return s.substring(0, i) + s.substring(i + 1);
        return s.substring(0, s.length() - 1);
    }
}
