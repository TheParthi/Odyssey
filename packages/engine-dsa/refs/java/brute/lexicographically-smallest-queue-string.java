import java.util.*;

class Solution {
    public String solve(String s, int k) {
        Set<String> seen = new HashSet<>();
        seen.add(s);
        List<String> queue = new ArrayList<>();
        queue.add(s);
        String best = s;
        for (int i = 0; i < queue.size(); i++) {
            String cur = queue.get(i);
            if (cur.compareTo(best) < 0) best = cur;
            for (int j = 0; j < k; j++) {
                String next = cur.substring(0, j) + cur.substring(j + 1) + cur.charAt(j);
                if (seen.contains(next)) continue;
                seen.add(next);
                queue.add(next);
            }
        }
        return best;
    }
}
