import java.util.*;

class Solution {
    public String solve(String str1, String str2) {
        List<Character> chars = new ArrayList<>();
        for (int i = 0; i < str1.length(); i++) chars.add(str1.charAt(i));
        for (int j = 0; j < str2.length(); j++) chars.add(str2.charAt(j));
        StringBuilder out = new StringBuilder();
        for (char c : chars) out.append(c);
        return out.toString();
    }
}
