import java.util.*;

class Solution {
    public String solve(String s) {
        StringBuilder kept = new StringBuilder();
        for (int i = 0; i < s.length(); i++) if (s.charAt(i) != ' ') kept.append(s.charAt(i));
        return kept.toString();
    }
}
