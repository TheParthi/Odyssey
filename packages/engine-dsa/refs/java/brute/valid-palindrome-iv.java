import java.util.*;

class Solution {
    public boolean solve(String s) {
        String rev = new StringBuilder(s).reverse().toString();
        int diff = 0;
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) != rev.charAt(i)) {
                diff++;
            }
        }
        return diff <= 4;
    }
}
