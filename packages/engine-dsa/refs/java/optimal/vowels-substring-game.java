import java.util.*;

class Solution {
    public boolean solve(String s) {
        for (int i = 0; i < s.length(); i++) if ("aeiou".indexOf(s.charAt(i)) >= 0) return true;
        return false;
    }
}
