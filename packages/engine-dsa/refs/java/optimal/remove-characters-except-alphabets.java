import java.util.*;

class Solution {
    public String solve(String str) {
        StringBuilder kept = new StringBuilder();
        for (int i = 0; i < str.length(); i++) {
            char c = str.charAt(i);
            if ((c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z')) kept.append(c);
        }
        return kept.toString();
    }
}
