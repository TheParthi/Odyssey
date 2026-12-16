import java.util.*;

class Solution {
    public String solve(String[] dictionary, String sentence) {
        String[] words = sentence.split(" ", -1);
        for (int i = 0; i < words.length; i++) {
            String root = words[i];
            for (String r : dictionary) if (words[i].startsWith(r) && r.length() < root.length()) root = r;
            words[i] = root;
        }
        return String.join(" ", words);
    }
}
