import java.util.*;

class Solution {
    public String solve(String s) {
        Map<Character, Integer> last = new HashMap<>();
        for (int i = 0; i < s.length(); i++) last.put(s.charAt(i), i);
        StringBuilder stack = new StringBuilder();
        Set<Character> seen = new HashSet<>();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (seen.contains(c)) continue;
            while (stack.length() > 0 && stack.charAt(stack.length() - 1) > c && last.get(stack.charAt(stack.length() - 1)) > i) {
                seen.remove(stack.charAt(stack.length() - 1));
                stack.setLength(stack.length() - 1);
            }
            stack.append(c);
            seen.add(c);
        }
        return stack.toString();
    }
}
