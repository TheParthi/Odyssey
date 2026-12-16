import java.util.*;

class Solution {
    public boolean solve(String[] numbers) {
        List<Map<Character, Integer>> kids = new ArrayList<>();
        List<Boolean> end = new ArrayList<>();
        kids.add(new HashMap<>()); end.add(false);
        for (String num : numbers) {
            int node = 0;
            for (char d : num.toCharArray()) {
                if (end.get(node)) return false;
                Integer nx = kids.get(node).get(d);
                if (nx == null) { nx = kids.size(); kids.get(node).put(d, nx); kids.add(new HashMap<>()); end.add(false); }
                node = nx;
            }
            if (!kids.get(node).isEmpty()) return false;
            end.set(node, true);
        }
        return true;
    }
}
