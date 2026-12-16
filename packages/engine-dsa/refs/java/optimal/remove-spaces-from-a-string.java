import java.util.*;

class Solution {
    public String solve(String str) {
        StringBuilder kept = new StringBuilder();
        for (int i = 0; i < str.length(); i++) if (str.charAt(i) != ' ') kept.append(str.charAt(i));
        return kept.toString();
    }
}
