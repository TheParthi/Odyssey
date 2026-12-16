import java.util.*;

class Solution {
    public int solve(String s) {
        List<String> list = new ArrayList<>();
        for (int i = 0; i < s.length(); i++)
            for (int j = i + 1; j <= s.length(); j++) {
                String sub = s.substring(i, j);
                if (!list.contains(sub)) list.add(sub);
            }
        return list.size();
    }
}
