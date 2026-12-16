import java.util.*;

class Solution {
    public boolean solve(String s) {
        Set<Character> open = new HashSet<>();
        for (char c : s.toCharArray()) if (!open.remove(c)) open.add(c);
        return open.size() <= 1;
    }
}
