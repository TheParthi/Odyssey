import java.util.*;

class Solution {
    public int solve(String s) {
        List<Map<Character, Integer>> kids = new ArrayList<>();
        kids.add(new HashMap<>());
        int count = 0;
        for (int i = 0; i < s.length(); i++) {
            int node = 0;
            for (int j = i; j < s.length(); j++) {
                Integer nx = kids.get(node).get(s.charAt(j));
                if (nx == null) { nx = kids.size(); kids.get(node).put(s.charAt(j), nx); kids.add(new HashMap<>()); count++; }
                node = nx;
            }
        }
        return count;
    }
}
