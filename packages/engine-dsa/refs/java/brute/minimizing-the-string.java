import java.util.*;

class Solution {
    public String solve(String s) {
        String best = s;
        for (int i = 0; i < s.length(); i++) {
            String cand = s.substring(0, i) + s.substring(i + 1);
            if (cand.compareTo(best) < 0) best = cand;
        }
        return best;
    }
}
