import java.util.*;

class Solution {
    public String solve(String s) {
        Set<Character> seen = new HashSet<>();
        StringBuilder out = new StringBuilder();
        for (char ch : s.toCharArray()) if (seen.add(ch)) out.append(ch);
        return out.toString();
    }
}
