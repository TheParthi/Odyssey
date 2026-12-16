import java.util.*;

class Solution {
    public String solve(String[] dictionary, String sentence) {
        String[] words = sentence.split(" ", -1);
        List<Map<Character, Integer>> trie = new ArrayList<>();
        List<Boolean> end = new ArrayList<>();
        trie.add(new HashMap<>()); end.add(false);
        for (String r : dictionary) {
            int node = 0;
            for (char c : r.toCharArray()) {
                Integer nx = trie.get(node).get(c);
                if (nx == null) { nx = trie.size(); trie.get(node).put(c, nx); trie.add(new HashMap<>()); end.add(false); }
                node = nx;
            }
            end.set(node, true);
        }
        for (int i = 0; i < words.length; i++) {
            int node = 0;
            for (int k = 0; k < words[i].length(); k++) {
                Integer nx = trie.get(node).get(words[i].charAt(k));
                if (nx == null) break;
                node = nx;
                if (end.get(node)) { words[i] = words[i].substring(0, k + 1); break; }
            }
        }
        return String.join(" ", words);
    }
}
