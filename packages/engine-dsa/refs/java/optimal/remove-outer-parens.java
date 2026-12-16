import java.util.*;

class Solution {
    public String solve(String s) {
        int depth = 0;
        StringBuilder out = new StringBuilder();
        for (char ch : s.toCharArray()) {
            if (ch == '(') {
                if (depth > 0) out.append(ch);
                depth++;
            } else {
                depth--;
                if (depth > 0) out.append(ch);
            }
        }
        return out.toString();
    }
}
