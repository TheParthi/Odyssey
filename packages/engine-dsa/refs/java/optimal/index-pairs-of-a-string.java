import java.util.*;

class Solution {
    public int[][] solve(String text, String[] words) {
        List<Map<Character, Integer>> kids = new ArrayList<>();
        List<Boolean> end = new ArrayList<>();
        kids.add(new HashMap<>()); end.add(false);
        for (String w : words) {
            int node = 0;
            for (char c : w.toCharArray()) {
                Integer nx = kids.get(node).get(c);
                if (nx == null) { nx = kids.size(); kids.get(node).put(c, nx); kids.add(new HashMap<>()); end.add(false); }
                node = nx;
            }
            end.set(node, true);
        }
        List<int[]> pairs = new ArrayList<>();
        for (int i = 0; i < text.length(); i++) {
            int node = 0;
            for (int j = i; j < text.length(); j++) {
                Integer nx = kids.get(node).get(text.charAt(j));
                if (nx == null) break;
                node = nx;
                if (end.get(node)) pairs.add(new int[] { i, j });
            }
        }
        return pairs.toArray(new int[0][]);
    }
}
