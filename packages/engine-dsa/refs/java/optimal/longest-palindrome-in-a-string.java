import java.util.*;

class Solution {
    public int solve(String s) {
        Set<Character> unpaired = new HashSet<>();
        int total = 0;
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            if (unpaired.contains(ch)) {
                unpaired.remove(ch);
                total += 2;
            } else {
                unpaired.add(ch);
            }
        }
        if (!unpaired.isEmpty()) total++;
        return total;
    }
}
