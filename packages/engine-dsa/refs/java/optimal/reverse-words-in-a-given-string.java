import java.util.*;

class Solution {
    public String solve(String s) {
        Deque<String> words = new ArrayDeque<>();
        StringBuilder word = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c != ' ') word.append(c);
            else if (word.length() > 0) { words.addFirst(word.toString()); word.setLength(0); }
        }
        if (word.length() > 0) words.addFirst(word.toString());
        return String.join(" ", words);
    }
}
