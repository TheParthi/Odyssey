import java.util.*;

class Solution {
    public int solve(String s, String target) {
        int count = 0;
        for (int i = 0; i < s.length(); i++) if (String.valueOf(s.charAt(i)).equals(target)) count++;
        return count;
    }
}
