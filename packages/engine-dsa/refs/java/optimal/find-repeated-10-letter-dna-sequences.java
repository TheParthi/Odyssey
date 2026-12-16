import java.util.*;

class Solution {
    public String[] solve(String s) {
        Set<String> seen = new HashSet<>();
        Set<String> repeated = new LinkedHashSet<>();
        for (int i = 0; i + 10 <= s.length(); i++) {
            String piece = s.substring(i, i + 10);
            if (!seen.add(piece)) repeated.add(piece);
        }
        return repeated.toArray(new String[0]);
    }
}
