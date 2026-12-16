import java.util.*;

class Solution {
    public int solve(String s) {
        char[] g = s.toCharArray();
        Arrays.sort(g);
        String goal = new String(g);
        Map<String, Integer> dist = new HashMap<>();
        dist.put(s, 0);
        List<String> queue = new ArrayList<>();
        queue.add(s);
        int head = 0;
        while (head < queue.size()) {
            String cur = queue.get(head);
            head++;
            if (cur.equals(goal)) return dist.get(cur);
            for (int i = 0; i < cur.length(); i++) {
                for (int j = i + 2; j <= cur.length(); j++) {
                    if (i == 0 && j == cur.length()) continue;
                    char[] mid = cur.substring(i, j).toCharArray();
                    Arrays.sort(mid);
                    String next = cur.substring(0, i) + new String(mid) + cur.substring(j);
                    if (!dist.containsKey(next)) {
                        dist.put(next, dist.get(cur) + 1);
                        queue.add(next);
                    }
                }
            }
        }
        return -1;
    }
}
