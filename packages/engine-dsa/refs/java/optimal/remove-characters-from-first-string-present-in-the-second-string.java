import java.util.*;

class Solution {
    public String solve(String str1, String str2) {
        Set<Character> banned = new HashSet<>();
        for (char c : str2.toCharArray()) banned.add(c);
        StringBuilder sb = new StringBuilder();
        for (char c : str1.toCharArray()) if (!banned.contains(c)) sb.append(c);
        return sb.toString();
    }
}
