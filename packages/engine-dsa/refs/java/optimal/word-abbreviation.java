import java.util.*;

class Solution {
    private static String shorten(String w, int p) {
        String s = w.substring(0, p) + (w.length() - p - 1) + w.charAt(w.length() - 1);
        return s.length() < w.length() ? s : w;
    }

    public String[] solve(String[] words) {
        List<Map<Character, Integer>> kids = new ArrayList<>();
        List<Integer> count = new ArrayList<>();
        Map<String, Integer> roots = new HashMap<>();
        for (String w : words) {
            String key = w.length() + "" + w.charAt(w.length() - 1);
            Integer node = roots.get(key);
            if (node == null) { node = kids.size(); roots.put(key, node); kids.add(new HashMap<>()); count.add(0); }
            for (char c : w.toCharArray()) {
                Integer nx = kids.get(node).get(c);
                if (nx == null) { nx = kids.size(); kids.get(node).put(c, nx); kids.add(new HashMap<>()); count.add(0); }
                node = nx;
                count.set(node, count.get(node) + 1);
            }
        }
        String[] out = new String[words.length];
        for (int t = 0; t < words.length; t++) {
            String w = words[t];
            int node = roots.get(w.length() + "" + w.charAt(w.length() - 1));
            int k = 0;
            while (k == 0 || count.get(node) > 1) { node = kids.get(node).get(w.charAt(k)); k++; }
            out[t] = shorten(w, k);
        }
        return out;
    }
}
