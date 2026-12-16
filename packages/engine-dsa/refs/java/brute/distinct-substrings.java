import java.util.*;

class Solution {
    public int solve(String s) {
        Set<String> seen = new HashSet<>();
        seen.add("");
        for (int i = 0; i < s.length(); i++)
            for (int j = i + 1; j <= s.length(); j++) seen.add(s.substring(i, j));
        return seen.size();
    }
}
