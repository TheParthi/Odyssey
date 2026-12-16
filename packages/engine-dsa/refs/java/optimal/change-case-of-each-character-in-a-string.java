import java.util.*;

class Solution {
    public String solve(String s) {
        StringBuilder out = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c >= 'a' && c <= 'z') out.append((char) (c - 32));
            else if (c >= 'A' && c <= 'Z') out.append((char) (c + 32));
            else out.append(c);
        }
        return out.toString();
    }
}
