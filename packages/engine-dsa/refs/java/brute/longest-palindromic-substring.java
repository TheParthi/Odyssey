import java.util.*;

class Solution {
    public String solve(String s) {
        String best = "";
        for (int i = 0; i < s.length(); i++)
            for (int j = i; j < s.length(); j++) {
                String sub = s.substring(i, j + 1);
                if (sub.length() > best.length() && sub.equals(new StringBuilder(sub).reverse().toString())) best = sub;
            }
        return best;
    }
}
