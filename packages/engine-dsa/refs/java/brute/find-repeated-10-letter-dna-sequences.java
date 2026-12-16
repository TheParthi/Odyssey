import java.util.*;

class Solution {
    public String[] solve(String s) {
        List<String> found = new ArrayList<>();
        for (int i = 0; i + 10 <= s.length(); i++) {
            String piece = s.substring(i, i + 10);
            for (int j = i + 1; j + 10 <= s.length(); j++)
                if (s.substring(j, j + 10).equals(piece) && !found.contains(piece)) found.add(piece);
        }
        return found.toArray(new String[0]);
    }
}
