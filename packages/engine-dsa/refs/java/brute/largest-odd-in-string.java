import java.util.*;

class Solution {
    public String solve(String s) {
        String best = "";
        for (int i = 0; i < s.length(); i++)
            for (int j = i; j < s.length(); j++) {
                String sub = s.substring(i, j + 1);
                if (sub.charAt(0) == '0' || (sub.charAt(sub.length() - 1) - '0') % 2 == 0) continue;
                if (sub.length() > best.length() || (sub.length() == best.length() && sub.compareTo(best) > 0)) best = sub;
            }
        return best;
    }
}
