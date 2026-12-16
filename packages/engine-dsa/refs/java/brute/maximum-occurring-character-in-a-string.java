import java.util.*;

class Solution {
    public String solve(String s) {
        char best = s.charAt(0);
        int bestCount = 0;
        for (int i = 0; i < s.length(); i++) {
            int count = 0;
            for (int j = 0; j < s.length(); j++) {
                if (s.charAt(j) == s.charAt(i)) {
                    count++;
                }
            }
            if (count > bestCount || (count == bestCount && s.charAt(i) < best)) {
                best = s.charAt(i);
                bestCount = count;
            }
        }
        return String.valueOf(best);
    }
}
