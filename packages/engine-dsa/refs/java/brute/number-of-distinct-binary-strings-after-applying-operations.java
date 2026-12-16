import java.util.*;

class Solution {
    public int solve(String s, int k) {
        Set<String> seen = new LinkedHashSet<>();
        seen.add(s);
        List<String> queue = new ArrayList<>();
        queue.add(s);
        int head = 0;
        while (head < queue.size()) {
            String cur = queue.get(head);
            head++;
            for (int i = 0; i + k <= cur.length(); i++) {
                StringBuilder next = new StringBuilder(cur.substring(0, i));
                for (int j = i; j < i + k; j++) next.append(cur.charAt(j) == '0' ? '1' : '0');
                next.append(cur.substring(i + k));
                String value = next.toString();
                if (!seen.contains(value)) {
                    seen.add(value);
                    queue.add(value);
                }
            }
        }
        return seen.size() % 1000000007;
    }
}
