import java.util.*;

class Solution {
    public String solve(String s) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c == 'z' || c == 'Z') out.append((char) (c - 25));
            else if ((c >= 'a' && c < 'z') || (c >= 'A' && c < 'Z')) out.append((char) (c + 1));
            else out.append(c);
        }
        return out.toString();
    }
}
