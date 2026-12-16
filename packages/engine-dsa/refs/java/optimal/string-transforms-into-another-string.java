import java.util.*;

class Solution {
    public boolean solve(String str1, String str2) {
        if (str1.equals(str2)) return true;
        Map<Character, Character> to = new HashMap<>();
        for (int i = 0; i < str1.length(); i++) {
            char a = str1.charAt(i), b = str2.charAt(i);
            Character t = to.get(a);
            if (t != null && t != b) return false;
            to.put(a, b);
        }
        Set<Character> used = new HashSet<>();
        for (char c : str2.toCharArray()) used.add(c);
        return used.size() < 26;
    }
}
