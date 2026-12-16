import java.util.*;

class Solution {
    public String[] solve(String s) {
        List<String[]> groups = new ArrayList<>();
        int i = 0;
        while (i < s.length()) {
            if (s.charAt(i) == '{') {
                int close = s.indexOf('}', i);
                groups.add(s.substring(i + 1, close).split(",", -1));
                i = close + 1;
            } else { groups.add(new String[] {String.valueOf(s.charAt(i))}); i++; }
        }
        List<String> words = new ArrayList<>();
        words.add("");
        for (String[] options : groups) {
            List<String> next = new ArrayList<>();
            for (String w : words) for (String c : options) next.add(w + c);
            words = next;
        }
        Collections.sort(words);
        return words.toArray(new String[0]);
    }
}
