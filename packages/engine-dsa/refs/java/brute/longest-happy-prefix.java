import java.util.*;

class Solution {
    public String solve(String s) {
        for (int len = s.length() - 1; len > 0; len--)
            if (s.substring(0, len).equals(s.substring(s.length() - len))) return s.substring(0, len);
        return "";
    }
}
