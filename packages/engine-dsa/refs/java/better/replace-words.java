import java.util.*;

class Solution {
    public String solve(String[] dictionary, String sentence) {
        HashSet<String> roots = new HashSet<>(Arrays.asList(dictionary));
        String[] words = sentence.split(" ", -1);
        for (int i = 0; i < words.length; i++) {
            for (int len = 1; len <= words[i].length(); len++) {
                String prefix = words[i].substring(0, len);
                if (roots.contains(prefix)) { words[i] = prefix; break; }
            }
        }
        return String.join(" ", words);
    }
}
