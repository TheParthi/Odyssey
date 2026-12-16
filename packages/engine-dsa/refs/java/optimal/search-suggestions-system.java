import java.util.*;

class Solution {
    public String[][] solve(String[] products, String searchWord) {
        String[] sorted = products.clone();
        Arrays.sort(sorted);
        List<Map<Character, Integer>> kids = new ArrayList<>();
        List<List<String>> top = new ArrayList<>();
        kids.add(new HashMap<>()); top.add(new ArrayList<>());
        for (String w : sorted) {
            int node = 0;
            for (char c : w.toCharArray()) {
                Integer nx = kids.get(node).get(c);
                if (nx == null) { nx = kids.size(); kids.get(node).put(c, nx); kids.add(new HashMap<>()); top.add(new ArrayList<>()); }
                node = nx;
                if (top.get(node).size() < 3) top.get(node).add(w);
            }
        }
        String[][] out = new String[searchWord.length()][];
        int node = 0;
        for (int k = 0; k < searchWord.length(); k++) {
            Integer nx = node == -1 ? null : kids.get(node).get(searchWord.charAt(k));
            node = nx == null ? -1 : nx;
            out[k] = node == -1 ? new String[0] : top.get(node).toArray(new String[0]);
        }
        return out;
    }
}
