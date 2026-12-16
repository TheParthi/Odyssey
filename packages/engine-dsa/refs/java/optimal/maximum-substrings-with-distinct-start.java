import java.util.*;

class Solution {
    public int solve(String s) {
        Set<Character> starts = new HashSet<>();
        for (int i = 0; i < s.length(); i++) starts.add(s.charAt(i));
        return starts.size();
    }
}
