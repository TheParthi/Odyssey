import java.util.*;

class Solution {
    public String solve(String s, int k) {
        if (k >= 2) {
            char[] c = s.toCharArray();
            Arrays.sort(c);
            return new String(c);
        }
        String best = s;
        for (int i = 1; i < s.length(); i++) {
            String turned = s.substring(i) + s.substring(0, i);
            if (turned.compareTo(best) < 0) best = turned;
        }
        return best;
    }
}
