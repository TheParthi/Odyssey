import java.util.*;

class Solution {
    public boolean solve(String s, String goal) {
        if (s.length() != goal.length()) return false;
        for (int k = 0; k < s.length(); k++)
            if ((s.substring(k) + s.substring(0, k)).equals(goal)) return true;
        return false;
    }
}
